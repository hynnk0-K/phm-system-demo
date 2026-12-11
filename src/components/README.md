# 컴포넌트

화면을 만들 때 UI는 직접 만들지 말고 이 폴더의 컴포넌트를 우선 찾아 씁니다.
없으면 새로 만들기 전에 이 레이어에 추가할지부터 검토하세요.

## 왜 이 레이어를 거치나 (디자인 시스템)

화면이 `el-button`·`<table>` 같은 걸 직접 쓰면, 색·간격·상태·동작이 화면마다 제각각이 되고
나중에 디자인 시스템을 바꿀 때 모든 화면을 일일이 고쳐야 합니다.

그래서 **표준 UI를 이 레이어에 모아두고 화면은 그것만 꺼내 씁니다.**

- 디자인 토큰(색·variant·상태)을 **한 곳에서 통제**합니다. 여기만 고치면 전 화면에 반영됩니다.
- Element Plus 같은 외부 라이브러리 의존을 이 레이어 안에 **격리**합니다.
- 표·표준 표 동작처럼 반복되는 패턴을 **한 번만 구현**해 화면마다 재개발하지 않습니다.

## 어디서 꺼내 쓰나

| 레이어        | 용도                                                                 |
| ------------- | -------------------------------------------------------------------- |
| `app/`        | 앱 표준 UI (Element Plus 래퍼 + foundation). 화면에서 직접 import    |
| `common/`     | 여러 화면에서 재사용하는 조합 UI (layout·filter·form·feedback·chart) |
| `data-table/` | 표 전용 (조회·페이지네이션·체크·인라인 편집)                         |

> 특정 도메인에서만 쓰는 UI는 여기 두지 않고 해당 `feature` 안에 둡니다.

## `app/` — 앱 표준 UI

Element Plus를 화면에서 직접 쓰지 않고 이 레이어가 흡수합니다. 화면에서는 `el-*` 대신 `App*`를 씁니다.

- `AppButton`, `AppInput`처럼 `App` prefix를 붙입니다. (`Typography`·`Icon`은 foundation이라 예외)
- `size`·`variant`·`disabled`·`loading` 같은 공통 props 이름은 컴포넌트 간 일관되게 맞춥니다.
- 색·border·shadow 등 시각 스타일은 컴포넌트 SCSS에서 관리합니다. 화면에서 색을 직접 덮어쓰지 않습니다.
- 아직 래퍼가 없는 Element Plus 컴포넌트는 화면에서 직접 써도 되지만, 반복되면 여기 래퍼 추가를 먼저 검토합니다.

목록:

- **입력**: `AppInput` · `AppTextarea` · `AppSelect`(`multiple` 지원) · `AppCheckbox` · `AppSwitch` · `AppDatePicker` · `AppDateRangePicker` · `AppTreeSelect`
- **액션/탐색**: `AppButton` · `AppButtonGroup` · `AppDropdown` · `AppTabs` · `AppSegmentedTabs` · `AppPagination` · `AppTree`
- **표시/피드백**: `Typography` · `Icon` · `AppBadge` · `AppChip` · `AppModal` · `AppPopover` · `AppDivider` · `AppSkeleton` · `AppCarousel`

> 전체 목록은 [app/](./app/) 폴더, variant·상태·props는 Storybook(`pnpm storybook`)에서 확인합니다.

## `common/` — 조합 UI

여러 화면에서 재사용되는 조합형 UI입니다. 한 화면에서만 쓰면 `feature` 안에 두세요.

- **layout**: `PageHeader` · `PageHeaderContent` · `ContentSection` · `ContentSurface` · `SectionPanel`
- **filter**: `FilterBar` · `FilterChips`
- **form**: `FormField`
- **feedback**: `FeedbackModal` · `UploadModal` · 토스트(`ToastContainer`)
- **chart**: `Chart` (ECharts 공통 래퍼, `:option`으로 사용)

## `data-table/` — 표

표는 직접 만들지 않습니다. 조회·페이지네이션·체크·인라인 편집 같은 표 동작을 매번 손으로 짜면
화면마다 미묘하게 달라지고 버그가 생기므로, 이 레이어가 그 흐름을 **한 곳에서 표준화**합니다.

- **`AppTable`** (기본): 조회·페이지네이션·체크·인라인 편집이 필요한 거의 모든 동적 표.
  데이터는 `useAppTableData`, 편집/저장/삭제는 `useAppTableEditing` composable과 짝지어 씁니다.
- **`DataTable`**: 페이지네이션·정렬·선택이 없는 **정적 표시용** 표 (통계 비교, 요약 등). `AppTable`이 내부에서 wrap합니다.
- 판단 기준: "조회/체크/편집/페이지네이션 중 하나라도 필요한가?" → 있으면 `AppTable`, 순수 정적이면 `DataTable`.

```vue
<AppTable
  v-model:page="page"
  v-model:page-size="pageSize"
  :columns="columns"
  :data="rows"
  :total="total"
  :loading="loading"
/>
```

> 조회·검색 재조회·저장·셀 병합 등 사용법 상세는 [data-table/README.md](./data-table/README.md)를 참고하세요.
