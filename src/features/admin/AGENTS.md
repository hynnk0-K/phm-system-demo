# AGENTS.md — admin feature

## 목적

- 이 문서는 `src/features/admin` 하위 관리자 화면 작업 규칙이다.
- 관리자 화면은 대부분 **조회 필터 + 페이지네이션 테이블 + 인라인 등록/편집/삭제** 패턴을 따른다.
- 표준 빌딩 블록은 `AppTable` + `useAppTableData` + `useAppTableEditing` 조합이다. 자세한 API는 [`src/components/data-table/README.md`](../../components/data-table/README.md)를 참고한다.

---

## 관리자 페이지 기본 구조

```
PageHeaderContent       ← 검색 필터가 있는 화면에서만 페이지 템플릿 상단에 선언
  └─ <Domain>Filter     ← FilterBar + 필터 입력 + 조회 버튼
ContentSurface          ← 흰 배경/보더/라운드만 담당하는 외곽 컨테이너
ContentSection          ← 헤더/본문 레이아웃
  ├─ #header-left       ← FilterChips (활성 필터 표시)
  ├─ #header-right      ← 액션 버튼 (추가, 삭제, 저장 등)
  └─ AppTable           ← 표준 인라인 편집 테이블
```

---

## 컴포넌트 분리 기준

한 페이지에 **독립적인 테이블 패널이 2개 이상** 있으면 패널별로 컴포넌트를 분리한다.

```
src/features/admin/<domain>/
  <Domain>Page.vue              ← 얇은 조합 페이지 (필터 상태 소유, 패널 조합)
  components/
    <Domain>Filter.vue          ← 페이지 헤더 필터
    <Domain>Table.vue           ← 첫 번째 테이블 패널
    <SubDomain>Table.vue        ← 두 번째 테이블 패널
```

### 분리 시 역할 분담

- **Page**: 필터 상태(`useSearchFilter` 또는 reactive) 소유, 패널 간 공유 상태(예: 선택된 그룹 코드) 관리, `appliedFilters` / 필터 칩을 패널에 props/emit으로 전달.
- **Panel**: 자체 테이블 데이터, 페이지네이션, 편집/체크 상태, 액션 핸들러 소유. `useAppTableData` + `useAppTableEditing`을 직접 사용.

```vue
<!-- Page -->
<CommonCodeTable :filters="appliedFilters" :group-code="selectedGroupCode" />
```

```ts
// Panel
defineProps<{
  filters: CommonCodeFilters
  groupCode?: string
}>()
```

### 분리하지 않아도 되는 경우

- 패널이 1개뿐인 단순 CRUD 화면 → Page 단일 파일로 구현.

---

## 공통 빌딩 블록

### `AppTable` + `useAppTableData` — 표준 테이블

```ts
import { type AppTableColumn, AppTable, useAppTableData } from '@/components/data-table'

const { rows, total, loading, page, pageSize, sort, refresh } = useAppTableData<Row>(
  async ({ page, pageSize, sort }) => {
    const result = await callApi(
      () => getRows({ page: page - 1, size: pageSize, sort, ...appliedFilters }),
      { errorToast: { text: '목록을 불러오지 못했습니다.' } },
    )
    if (!result) return
    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
)
```

- **검색 재조회는 신호로 자동 처리된다.** 페이지가 `useSearchFilter`를 쓰면 조회/엔터·칩 제거 때마다 `useAppTableData`(`refreshOnSearch` 기본 `true`)가 신호를 구독해 검색조건이 같아도 1페이지부터 재조회한다. fetcher 클로저가 `appliedFilters`를 읽으므로 화면에 `tableRef`·`onSearch`·`refreshDeps(appliedFilters)` 배선이 필요 없다.
- **`refreshDeps`는 비검색 의존성 전용**이다(예: 부모 선택 `groupCode`/`selectedMenuCode`). 검색 필터를 `refreshDeps`에 넣으면 신호와 겹쳐 더블 패치 → 금지.
- 모달·보조 표가 검색 페이지 안에 있어 끌려가면 안 되거나 자체 조회 흐름을 가지면 `{ refreshOnSearch: false }`.
- `AppTable`에는 `v-model:page`, `v-model:page-size`, `v-model:sort`로 연결한다.
- **정렬(서버 정렬)은 3곳을 모두 배선해야 동작한다**: `v-model:sort` 바인딩 + `sort` 구조분해 + fetcher의 `sort`를 API 파라미터로 전달. 하나라도 빠지면 정렬 아이콘만 바뀌고 순서는 그대로다.
- `row.id`가 `string`/`number`면 행 식별자는 자동 추론된다. 다른 키가 필요하면 `:get-row-id="(row) => row.code"`로 명시한다.

### `useAppTableEditing` — 인라인 편집 / 등록 / 삭제

```ts
import { useAppTableEditing, type AppTableRef } from '@/components/data-table'

const tableRef = useTemplateRef<AppTableRef<Row>>('tableRef')

const {
  hasCheckedRows,
  isEditing,
  updateField,
  addRow,
  deleteCheckedRows,
  saveCheckedRows,
  hasFieldError,
} = useAppTableEditing<Row>({
  tableRef,
  rows,
  total,
  refresh,
  // 응답 타입이 전부 optional이면 매퍼 재사용으로 기본값 나열 중복 제거
  createRow: () => mapResponseToRow({}),
})
```

- `AppTable`에 `editable`을 켜면 더블클릭으로 편집 모드 토글, 편집된 행은 자동 체크. `status` 전이(`none → edited`, 추가 시 `added`)는 `AppTable`이 자동 처리하므로 `onRowChange`로 직접 적지 않는다(추가 도메인 로직이 필요할 때만). 상태 배지는 `columns`에 넣지 말고 `AppTable`에 `edit-status` prop만 켠다.
- **저장은 `saveCheckedRows`로 처리한다.** `status` 분기·`callApi`·토스트·`refresh`·행별 부분실패 처리를 화면에서 손으로 반복하지 않는다.
- 필수값은 `requiredFields` + 셀의 `:error="hasFieldError(row.original, '필드')"`로 검증/표시한다. 페이로드 변환은 `@/utils/form`의 `optionalText`/`optionalNumber`를 쓴다.
- 자세한 `saveCheckedRows`/`requiredFields`/저장 동작은 [data-table README](../../components/data-table/README.md)를 참고한다.

### `useSearchFilter` — 검색 필터 상태

```ts
const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter({
    fields: [
      { key: 'name', label: '이름' },
      { key: 'code', label: '코드' },
    ],
  })
```

- `filters`: 입력 중인 값(`v-model` 바인딩)
- `appliedFilters`: 조회 버튼 클릭 시 확정된 값(API 파라미터)
- `activeFilterChips`: 활성 필터 칩 목록(`FilterChips`에 전달)
- `handleSearch()`: 조회 버튼 클릭 / 엔터 시 호출
- `removeFilter(key)`: 칩 제거 시 호출
- `updateFilter(key, value)`: 필터 입력 변경 시 호출(페이지마다 손으로 만들지 말고 이걸 destructure해서 쓴다)
- `useSearchFilter`는 조회/칩 제거 시 검색 신호를 provide한다. 같은 트리의 `useAppTableData`(`refreshOnSearch` 기본 on)가 이걸 구독해 **검색=항상 재조회**가 자동으로 된다. 표준 화면은 검색용 `refreshDeps`도, `onSearch`도 넘기지 않는다.
- `onSearch`는 **선택**이다. 조회 확정 시 별도 동작(예: `AlarmListPage`의 `searchParams` 객체 재생성)이 필요한 자체 흐름 화면만 `onSearch: () => ...`를 넘긴다.

### `callApi` — API 호출 공통 처리

```ts
import { callApi } from '@/utils/api/callApi'

const data = await callApi(() => getItems(), {
  errorToast: { text: '목록을 불러오지 못했습니다.' },
})
if (!data) return
```

| 옵션           | 타입                         | 설명                                               |
| -------------- | ---------------------------- | -------------------------------------------------- |
| `successToast` | `{ text?, title? } \| false` | 성공 토스트 (`false` 또는 생략 시 미표시)          |
| `errorToast`   | `{ text?, title? } \| false` | 실패 토스트 (`false` 시 비활성, 생략 시 기본 문구) |
| `loading`      | `Ref<boolean>`               | 호출 전후 자동 토글                                |

반환은 `Promise<T | undefined>` — 실패 시 `undefined`. 조회는 `if (!data)`로 가드한다.

뮤테이션(본문 없음)은 `async () => { await mutateApi(); return true }`처럼 **성공 시 truthy 값**을 반환해 구분한다.

### `@/utils/form` — 요청 페이로드 변환

행은 입력값을 문자열로 들고 있으므로 요청 변환 시 필드별 `.trim()`/`|| undefined`/숫자 파싱을 반복하지 말고 공통 헬퍼를 쓴다.

- `optionalText(v)`: 공백 포함 빈 문자열이면 `undefined`, 아니면 trim
- `optionalNumber(v)`: 빈 문자열·파싱 불가면 `undefined`, 아니면 `number`

```ts
import { optionalNumber, optionalText } from '@/utils/convert'

function toRequest(row: Row): XRequest {
  return {
    nameKo: row.nameKo.trim(), // 필수값은 .trim() 그대로 (의도 드러나게)
    nameEn: optionalText(row.nameEn),
    sortOrder: optionalNumber(row.sortOrder),
    isUse: row.isUse,
  }
}
```

### `PageHeaderContent` + `FilterBar` + `FilterChips` — 필터 UI

```html
<!-- Page 템플릿 상단 -->
<PageHeaderContent>
  <MyFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
</PageHeaderContent>

<!-- ContentSection #header-left -->
<FilterChips :chips="activeFilterChips" @remove="removeFilter" />
```

- `PageHeader`는 `MainLayout`에서 공통 렌더링하므로 직접 import하지 않는다.
- 브레드크럼 아래 콘텐츠가 없는 화면은 `PageHeaderContent`를 사용하지 않는다.
- `FilterBar` 내부 input에서 엔터 입력 시 `@search` 자동 발생.
- 필터 컴포넌트는 `FilterBar` + `AppInput`을 사용하고, 입력 변경은 필드 단위 `update-filter`로 부모에 전달한다.
- `defineEmits`는 공통 타입으로 추상화하지 말고 컴포넌트마다 `search`/`update-filter`를 인라인 리터럴로 명시한다(이벤트·페이로드를 그 자리에서 바로 읽을 수 있게).

```vue
<!-- components/MyFilter.vue -->
<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.name"
      label="이름"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'name', $event)"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppInput } from '@/components/app'
import { FilterBar } from '@/components/common/filter'

export interface MyFilters {
  name: string
}

defineProps<{ filters: MyFilters }>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: keyof MyFilters, value: string]
}>()
</script>
```

### `ContentSurface` / `ContentSection` — 패널 레이아웃

```html
<ContentSurface>
  <ContentSection title="목록 제목">
    <template #header-left>
      <FilterChips :chips="activeFilterChips" @remove="removeFilter" />
    </template>
    <template #header-right>
      <!-- 액션 버튼 그룹 -->
    </template>

    <AppTable ... />
  </ContentSection>
</ContentSurface>
```

`ContentSurface`는 흰 배경/보더/라운드 같은 외곽만 담당, `ContentSection`은 제목/헤더 슬롯과 본문 구조만 담당한다.

---

## 페이지 보일러플레이트

```vue
<template>
  <div class="my-page">
    <PageHeaderContent>
      <MyFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
    </PageHeaderContent>

    <ContentSurface class="my-page__panel">
      <MyTable :filters="appliedFilters" />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import ContentSurface from '@/components/common/ContentSurface.vue'
import PageHeaderContent from '@/components/common/PageHeaderContent.vue'
import { useSearchFilter } from '@/composables/useSearchFilter'

import MyFilter from './components/MyFilter.vue'
import MyTable from './components/MyTable.vue'

const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter({
    fields: [{ key: 'name', label: '이름' }],
  })
</script>
```

```vue
<!-- components/MyTable.vue -->
<template>
  <ContentSection title="목록">
    <template #header-right>
      <AppButton size="sm" tone="secondary" @click="addRow">추가</AppButton>
      <AppButton
        size="sm"
        tone="danger"
        variant="line"
        :disabled="!hasCheckedRows"
        @click="handleDelete"
      >
        삭제
      </AppButton>
      <AppButton size="sm" :disabled="!hasCheckedRows" @click="handleSave">저장</AppButton>
    </template>

    <AppTable
      ref="tableRef"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      selectable
      editable
      edit-status
    >
      <template #edit-cell-name="{ row }">
        <AppInput
          :model-value="row.original.name"
          full-width
          :error="hasFieldError(row.original, 'name')"
          error-message=""
          @update:model-value="(value) => updateField(row.original, 'name', value)"
        />
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { AppButton, AppInput } from '@/components/app'
import ContentSection from '@/components/common/ContentSection.vue'
import {
  type AppTableColumn,
  type AppTableEditableRow,
  AppTable,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'

// 편집 행 타입은 id/status를 직접 쓰지 말고 AppTableEditableRow를 extends 한다.
interface Row extends AppTableEditableRow {
  name: string
}

defineProps<{
  filters: { name: string }
}>()

const tableRef = useTemplateRef<AppTableRef<Row>>('tableRef')

// 상태 컬럼은 columns에 넣지 않는다. AppTable의 edit-status prop이 자동 주입한다.
const columns: AppTableColumn<Row>[] = [{ accessorKey: 'name', header: '이름' }]

const { rows, total, loading, page, pageSize, sort, refresh } = useAppTableData<Row>([])

const { hasCheckedRows, updateField, addRow, deleteCheckedRows, saveCheckedRows, hasFieldError } =
  useAppTableEditing<Row>({
    tableRef,
    rows,
    total,
    refresh,
    createRow: () => ({ name: '' }),
  })

async function handleDelete(): Promise<void> {
  await deleteCheckedRows({ request: (ids) => deleteItems(ids) })
}

async function handleSave(): Promise<void> {
  await saveCheckedRows({
    requiredFields: ['name'],
    toPayload: (row) => ({ name: row.name.trim() }), // optionalText/optionalNumber 활용
    create: (payload) => createItem(payload),
    update: (id, payload) => updateItem(id, payload),
  })
}
</script>
```

---

## 주의사항

- 행 추가/편집은 `AppTable`의 `editable` + `useAppTableEditing`으로 처리한다. 복잡한 검증 폼이 필요한 경우(다단계 입력, 파일 업로드 등)만 예외적으로 모달을 사용한다.
- 검색 재조회는 `useSearchFilter` 신호 + `useAppTableData`(`refreshOnSearch` 기본 on)가 자동 처리한다. 표준 화면은 검색용 `refreshDeps`도 `onSearch`도 넘기지 않는다(빈 `() => {}`도 금지). `refreshDeps`는 비검색 의존성(부모 선택 등) 전용, `onSearch`는 자체 조회 흐름(예: Alarm `searchParams`) 화면 전용.
- 저장은 `saveCheckedRows`로 처리한다(화면에서 `getCheckedRows()` + status 분기 + `callApi` 루프를 손으로 짜지 않는다). 필수값은 `requiredFields` + 셀 `:error="hasFieldError(...)"`. **트랜잭션이 없어 행별 처리한다**: 한 행 실패해도 나머지는 계속되고, 성공 행은 빠지고 실패 행은 dirty로 남아 재시도 가능. 부분 실패 시 `"N건 저장, M건 실패"` 토스트 + refresh 안 함.
- `deleteCheckedRows`는 성공 후 기본으로 `refresh()`를 호출해 1페이지부터 다시 조회한다. 페이지 유지가 꼭 필요한 케이스만 `refresh: false`로 끄고 caller가 직접 처리한다.
