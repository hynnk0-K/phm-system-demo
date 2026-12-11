# 표 (data-table)

조회·페이지네이션·체크·인라인 편집을 한 곳에서 처리하는 앱 표준 표입니다.
표는 직접 만들지 말고 여기 컴포넌트를 씁니다.

## 목차

- [컴포넌트 선택](#컴포넌트-선택) — `AppTable` vs `DataTable`
- [기본 테이블](#기본-테이블) — 기본 조회 표
- [데이터 조회](#데이터-조회) — `useAppTableData` (API·검색 재조회)
- [선택·편집](#선택편집) — `selectable` / `editable` / `useAppTableEditing`
- [저장](#저장) · [삭제](#삭제)
- [컬럼 고급](#컬럼-고급) — 커스텀 셀 · 정렬 · 셀 병합

## 컴포넌트 선택

| 컴포넌트    | 언제                                                           | 짝 composable                           |
| ----------- | -------------------------------------------------------------- | --------------------------------------- |
| `AppTable`  | 조회·페이지네이션·체크·편집 중 **하나라도** 필요한 동적 표     | `useAppTableData`, `useAppTableEditing` |
| `DataTable` | 페이지네이션·정렬·선택이 **전혀 없는** 정적 표시용 (통계·요약) | 없음                                    |

> `AppTable`이 내부에서 `DataTable`을 wrap합니다. 거의 모든 화면은 `AppTable`입니다.

핵심 import:

```ts
import { type AppTableColumn, AppTable, useAppTableData } from '@/components/data-table'
```

## 기본 테이블

```vue
<template>
  <AppTable
    v-model:page="page"
    v-model:page-size="pageSize"
    :columns="columns"
    :data="rows"
    :total="total"
    :loading="loading"
  />
</template>

<script setup lang="ts">
import { type AppTableColumn, AppTable, useAppTableData } from '@/components/data-table'

interface Row {
  id: number
  name: string
}

const columns: AppTableColumn<Row>[] = [{ accessorKey: 'name', header: '이름', width: 160 }]

const { rows, total, loading, page, pageSize } = useAppTableData<Row>([])
</script>
```

`useAppTableData`가 `rows`·`total`·`loading`·`page`·`pageSize`·`sort`·`refresh`를 관리합니다. `page`/`pageSize`/`sort`는 `v-model`로 연결합니다.

## 데이터 조회

### API 조회

fetcher를 넘기면 페이지·정렬 변경·검색 시 자동으로 호출됩니다.

```vue
<AppTable
  v-model:page="page"
  v-model:page-size="pageSize"
  v-model:sort="sort"
  :columns="columns"
  :data="rows"
  :total="total"
  :loading="loading"
  :error="error"
/>
```

```ts
const { rows, total, loading, error, page, pageSize, sort, refresh } = useAppTableData<Row>(
  async ({ page, pageSize, sort }) => {
    const result = await callApi(() => getRows({ page: page - 1, size: pageSize, sort }), {
      errorToast: { text: '목록을 불러오지 못했습니다.' },
    })
    if (!result) return // 실패 시 return만 — error 상태로 자동 전환
    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
)
```

> **정렬은 3곳을 모두 연결해야 동작합니다.** ① `v-model:sort` 바인딩 ② `sort` 구조분해 ③ fetcher 파라미터의 `sort`를 API에 전달.
> ①만 하고 ③을 빠뜨리면 정렬 아이콘만 바뀌고 순서는 그대로인 **조용한 무동작**이 됩니다.

- fetcher가 `undefined`를 반환하면(`callApi` 실패 등) `error`가 `true`가 되고, 테이블은 `empty-text` 대신 공통 에러 문구("데이터를 불러오지 못했습니다.")를 노출합니다. "정상 조회 0건"과 화면상 구분하기 위함입니다.
- `error`를 화면에서 보여주려면 `useAppTableData`의 `error`를 `:error`로 바인딩합니다(미바인딩 시 기존처럼 `empty-text`만 노출). 정상 빈 목록은 `{ data: [], total: 0 }`를 반환하면 됩니다.
- 구체적 실패 사유는 `callApi`의 `errorToast`로 안내하므로 테이블 문구는 공통 기본값으로 통일합니다. 화면별로 꼭 달라야 할 때만 `error-text`로 덮어씁니다.
- 모달처럼 **열릴 때만** 조회하려면 `{ immediate: false }`로 마운트 자동 조회를 끄고, 오픈 시점에 `refresh()`를 호출합니다.

### 검색 재조회

상위 페이지가 `useSearchFilter`(`@/composables/useSearchFilter`)를 쓰면, 조회 버튼·엔터·칩 제거마다 검색 신호가 올라갑니다. `useAppTableData`는 이 신호를 자동 구독해 **1페이지부터 재조회**합니다 (`refreshOnSearch` 기본 `true`). 화면에 별도 배선이 필요 없습니다.

- fetcher 클로저에서 `appliedFilters`를 **읽기만** 하면 됩니다. **검색 필터를 `refreshDeps`에 넣지 마세요** (신호와 겹쳐 더블 패치).
- `refreshDeps`는 검색이 아닌 reactive 의존성 전용입니다 (예: 부모가 고른 그룹 코드 → `refreshDeps: () => [props.groupCode]`).
- 보조 표·모달이 페이지 조회에 끌려가면 안 되면 `refreshOnSearch: false`로 끕니다.

```ts
useAppTableData<Row>(fetcher) // 상위에 useSearchFilter 있으면 자동 재조회
useAppTableData<Row>(fetcher, { refreshDeps: () => [props.groupCode] }) // 부모가 고른 키 바뀌면 재조회
```

## 순번 (showRowNumber)

`AppTable`은 **체크박스(`selectable`)가 없으면 맨 앞에 순번 컬럼을 자동 표시**합니다. 컬럼 정의에 직접 추가하지 않습니다. 번호는 현재 페이지 오프셋을 반영합니다(`(page-1)*pageSize + index + 1`).

```vue
<!-- selectable 아니므로 순번 자동 표시 -->
<AppTable :columns="columns" :data="rows" :total="total" />

<!-- 순번을 끄려면 -->
<AppTable :columns="columns" :data="rows" :total="total" :show-row-number="false" />
```

- 헤더 라벨 기본 `순번`, `row-number-label`로 변경 (예: `row-number-label="No"`).
- `selectable`이면 기본 off (체크박스가 맨 앞 컬럼). 필요하면 `show-row-number`로 강제 표시.
- 정적 `DataTable`(요약·통계 등 직접 사용)은 기본 off이며 `show-row-number`로 켭니다.

## 선택·편집

### 선택 (selectable)

```vue
<AppTable ref="tableRef" :columns="columns" :data="rows" :total="total" selectable />
```

체크 상태는 `AppTable`이 관리합니다. 체크된 행이 필요하면 `ref`로 가져옵니다.

```ts
const tableRef = useTemplateRef<AppTableRef<Row>>('tableRef')
const checkedRows = tableRef.value?.getCheckedRows() ?? []
```

`row.id`가 `string`/`number`면 식별자는 자동 추론됩니다. 다른 키면 `:get-row-id="(row) => row.code"`.

일부 행만 체크할 수 있거나(예: 트리의 그룹 행) 선택 개수에 상한이 있으면 아래 두 prop을 씁니다. 체크되지 않는 행은 체크박스 없이 자리만 유지하고, `hide-select-all`은 헤더 전체 선택만 감춥니다(컬럼은 유지).

```vue
<AppTable
  :columns="columns"
  :data="rows"
  :checked-row-ids="checkedIds"
  :is-row-selectable="(row) => row.kind === 'sensor'"
  selectable
  hide-select-all
  @update:checked-row-ids="handleCheckedChange"
/>
```

선택 개수 제한은 표가 알지 못하므로 `update:checked-row-ids`를 받아 호출부에서 되돌립니다(`checked-row-ids`를 직접 넘겨 제어할 때만 가능).

### 인라인 편집 (editable + useAppTableEditing)

`editable`을 켜면 행 더블클릭으로 편집 모드가 토글됩니다(편집 진입 시 자동 체크). 편집 셀은 `edit-cell-{columnId}` 슬롯으로 그립니다.

```vue
<AppTable
  ref="tableRef"
  :columns="columns"
  :data="rows"
  selectable
  editable
  edit-status
  :get-row-id="(row) => row.id"
>
  <template #edit-cell-name="{ row }">
    <AppInput
      :model-value="row.original.name"
      :error="hasFieldError(row.original, 'name')"
      error-message=""
      full-width
      @update:model-value="(v) => updateField(row.original, 'name', v)"
    />
  </template>
</AppTable>
```

편집 행 타입은 `id`/`status`를 직접 선언하지 말고 `AppTableEditableRow`를 `extends` 합니다. `status`는 자동으로 찍히므로(매퍼·`createRow`에 넣지 않음) optional로 둡니다.

트리 형태의 편집 표는 `is-row-selectable`과 `is-row-editable`로 그룹 행의 체크·편집을 막을 수 있습니다.
`is-row-visible`은 행을 화면에서만 숨겨 접힌 설비의 체크·편집 데이터를 보존합니다.
그룹 ID는 `get-row-id`에서 실제 데이터 ID와 겹치지 않는 문자열을 사용합니다.

```ts
import { type AppTableEditableRow } from '@/components/data-table'

interface EditableRow extends AppTableEditableRow {
  name: string
}

const tableRef = useTemplateRef<AppTableRef<EditableRow>>('tableRef')

const { updateField, addRow, saveCheckedRows, deleteCheckedRows, hasFieldError, hasCheckedRows } =
  useAppTableEditing<EditableRow>({
    tableRef,
    rows,
    total,
    refresh,
    createRow: () => ({ name: '' }), // 등록 payload 기본값만 (id·status 제외)
  })
```

`useAppTableEditing` 주요 반환:

| 항목                   | 용도                                                   |
| ---------------------- | ------------------------------------------------------ |
| `updateField(r,f,v)`   | 값 변경 + 변경 상태 표시                               |
| `addRow(overrides?)`   | 새 행을 맨 앞에 추가 (임시 음수 id 자동, `added` 상태) |
| `saveCheckedRows(..)`  | 체크된 added/edited 행 등록·수정 ([저장](#저장))       |
| `deleteCheckedRows(.)` | 체크된 행 삭제 ([삭제](#삭제))                         |
| `hasFieldError(r,f)`   | 필수값 미입력 셀의 `:error` 바인딩                     |
| `hasCheckedRows`       | 저장/삭제 버튼 disabled 처리                           |

- **상태 전이는 자동**입니다: `addRow` → `added`, 편집/`updateField`로 바뀐 기존 행 → `edited`. 직접 찍지 마세요.
- 데이터가 재조회되면(`loading` true→false) 체크/편집/변경 상태가 **자동으로 비워집니다**. 저장·삭제·검색·페이지 이동이 모두 `loading`을 토글하므로 수동 초기화가 필요 없습니다.
- **상태 컬럼**("추가"/"수정" 배지)은 `columns`에 넣지 말고 `edit-status` prop만 켜면 자동 주입됩니다.

## 저장

`saveCheckedRows`가 체크된 added/edited 행을 등록·수정합니다. `filter` + `if added create else update` + `callApi` + 토스트 + `refresh`를 손으로 반복하지 마세요.

```ts
await saveCheckedRows({
  requiredFields: ['nameKo'], // 빈 값이면 저장 차단 + 셀 에러 표시
  toPayload: (row) => toRequest(row), // undefined 반환 시 그 행만 조용히 제외
  create: (payload) => createX(payload),
  update: (id, payload) => updateX(id, payload),
  // successText?: 기본 '저장되었습니다.' / refresh?: 끄려면 false
})
```

- **행별로 처리하고 한 행이 실패해도 나머지는 계속**합니다. 성공 행은 `none`으로 바꿔 재저장·중복 생성을 막고, 실패 행은 dirty로 남겨 입력 보존 + 재시도 가능하게 합니다.
- 전부 성공: 토스트 + `refresh()` + `true`. 부분 실패: `"N건 저장, M건 실패…"` 토스트, **refresh 안 함**, `false`. 전부 실패: `"저장하지 못했습니다."`, `false`.
- 덮어쓰기 확인: 기존 데이터를 고친 행(`edited`)이 있으면 저장 전에 `"기존 데이터 N건을 덮어씁니다"` 확인 모달을 띄웁니다. 새로 추가한 행만이면 묻지 않습니다. 화면에서 따로 confirm을 붙이지 않습니다.
- 필수값: `requiredFields` 필드가 비면 저장을 막고, 셀에 `:error="hasFieldError(row.original,'필드')"`로 빨간 테두리를 표시합니다(`error-message=""`로 메시지는 끔). `updateField`로 채우면 자동 해제.

### 페이로드 변환 (@/utils/form)

행은 입력값을 문자열로 들고 있으므로 변환 시 헬퍼로 `.trim()`/`|| undefined`/숫자 파싱 반복을 줄입니다.

- `optionalText(v)`: 빈 문자열이면 `undefined`, 아니면 trim된 문자열
- `optionalNumber(v)`: 빈 문자열·파싱 불가면 `undefined`, 아니면 `number`

```ts
function toRequest(row: Row): XRequest {
  return {
    nameKo: row.nameKo.trim(), // 필수값은 .trim() 그대로 (의도 드러나게)
    nameEn: optionalText(row.nameEn),
    sortOrder: optionalNumber(row.sortOrder),
  }
}
```

## 삭제

`request`에 삭제 요청만 넘기면 됩니다. 영속(양수 id)/새 행(임시 음수 id) 분리, "새 행만이면 요청 스킵", `callApi` 래핑·토스트·`refresh`까지 자동 처리됩니다.

```ts
await deleteCheckedRows({ request: (ids) => deleteRows(ids) })
```

- 삭제 확인: 영속 행이 하나라도 체크돼 있으면 `feedback.confirmDelete`(경고 아이콘·빨간 삭제 버튼)로 `"선택한 N건을 삭제하시겠습니까?"`를 먼저 띄우고, 취소하면 `false`를 반환합니다. 새 행만이면 묻지 않습니다. 화면에서 따로 confirm을 붙이지 않습니다.
- `request`는 영속 `ids`를 받는 콜백이라 인자를 화면이 정합니다. 예: `request: (ids) => deleteRows(parentId, ids)`.
- 성공 문구는 `deleteSuccessText`로 변경. 화면에서 직접 rows를 지우는 등 커스텀은 `onDelete`(`{ rowIds, rows }`, `false` 반환 시 중단) + `refresh: false`.

## 컬럼 고급

### 커스텀 셀

- 보기 모드: `cell-{columnId}` 슬롯
- 편집 모드: `edit-cell-{columnId}` 슬롯

```vue
<template #cell-status="{ row }">
  <StatusBadge :status="row.original.status" />
</template>
```

### 정렬 (enableSorting / sortField)

헤더를 클릭하면 **전체 데이터 기준**으로 정렬합니다. 서버 페이징 표는 `sort` 파라미터로 서버가 정렬하고, 클라이언트가 전체 데이터를 가진 표는 프론트가 전체 배열을 정렬한 뒤 페이지를 자릅니다. 정렬을 바꿔도 **보던 페이지는 유지**되고, 검색 **초기화** 시에는 정렬도 함께 초기화됩니다.

컬럼은 기본 정렬 가능(`enableSorting` 기본 `true`)이라 `true`는 적지 않습니다. 막을 때만 `false`.

```ts
{ id: 'actions', header: '관리', enableSorting: false }
```

**정렬하려면 `accessorKey`가 반드시 있어야 합니다.** `id`만 있는 표시 전용 컬럼은 TanStack이 정렬을 허용하지 않아 아이콘이 뜨지 않습니다.

행 필드명과 서버 정렬 필드명이 다르면 `sortField`로 지정합니다. **웬만하면 행 필드명을 서버 필드명에 맞춰** `sortField` 없이 두고, 이름을 맞출 수 없을 때만 씁니다.

```ts
// 표시값이 로케일에 따라 Ko/En으로 갈리는 파생 컬럼 → 이름을 맞출 수 없다
{ accessorKey: 'equipmentName', header: '설비명', sortField: 'equipmentNameKo' }

// 화면은 초, 서버는 ms → 단위가 다르다 (accessorKey로 정렬 가능하게 만들고 sortField로 필드 지정)
{ id: 'hysteresisDurationSec', accessorKey: 'hysteresisDurationMs', header: '지속 시간(초)', sortField: 'hysteresisDurationMs' }
```

> 서버가 그 필드로 정렬하지 못하는 경우(조인·집계 파생 컬럼 등)엔 500이 날 수 있습니다. 그런 컬럼은 `enableSorting: false`로 막습니다.

### 컬럼 너비 조절 (resizableColumns)

`DataTable`에 `resizable-columns`를 주면 헤더 오른쪽 끝을 마우스로 드래그해 컬럼 너비를 바꿀 수 있습니다. 기본값은 꺼짐입니다.

```vue
<DataTable :columns="columns" :data="rows" fit-width resizable-columns hide-footer />
```

- 조절한 너비는 컬럼의 `width`보다 우선하며, 최소 40px입니다. 화면을 벗어나면(언마운트) 초기화됩니다.
- `fit-width`와 함께 쓰면 표 전체 폭은 그대로이고, 너비를 지정하지 않은 다른 컬럼이 남는 폭을 나눠 갖습니다.

### 셀 병합 (getCellRowSpan)

연속 행을 같은 값 기준으로 세로 병합합니다. 반환값이 `rowspan`이며 `0`이면 셀을 렌더링하지 않습니다.

```ts
const columns: AppTableColumn<Row>[] = [
  {
    accessorKey: 'groupCode',
    header: '그룹코드',
    getCellRowSpan: ({ row, rowIndex, rows }) => {
      if (rows[rowIndex - 1]?.groupCode === row.groupCode) return 0
      return rows[rowIndex + 1]?.groupCode === row.groupCode ? 2 : 1
    },
  },
]
```

체크박스도 같은 그룹으로 병합하려면 `:get-selection-row-span="getCellRowSpan"`을 넘깁니다(병합 그룹이 체크박스 1개로 함께 토글).
