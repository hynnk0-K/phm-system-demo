import type { ColumnDef } from '@tanstack/vue-table'

export const DEFAULT_PAGE_SIZE_OPTIONS = [20, 50, 100]

// 연속 행을 세로 병합할 때 rowspan을 계산하는 콜백. 0이면 해당 셀을 렌더링하지 않는다.
export type RowSpanResolver<T extends object> = (params: {
  row: T
  rowIndex: number
  rows: T[]
}) => number

// 연속 컬럼을 가로 병합할 때 colspan을 계산하는 콜백. 0이면 해당 셀을 렌더링하지 않는다.
export type ColSpanResolver<T extends object> = (params: {
  row: T
  rowIndex: number
  rows: T[]
}) => number

export type DataTableSortOrder = 'asc' | 'desc'

// 정렬 조건 하나. field 는 정렬 대상 필드명(서버 정렬 필드 또는 정적 배열의 행 필드)이다.
// 표의 정렬 상태는 DataTableSort[] 로, 배열 순서가 곧 정렬 우선순위다(앞이 1순위).
export interface DataTableSort {
  field: string
  order: DataTableSortOrder
}

export type DataTableColumn<T extends object> = ColumnDef<T> & {
  width?: number
  /** 정렬 시 사용할 필드명. 행 필드명과 서버 정렬 필드명이 다를 때 지정한다. 미지정 시 accessorKey(또는 id)를 쓴다. */
  sortField?: string
  getCellRowSpan?: RowSpanResolver<T>
  getCellColSpan?: ColSpanResolver<T>
}

export type AppTableColumn<T extends object> = DataTableColumn<T>

// 인라인 편집 테이블의 행 상태. 행 타입의 status 필드에 사용한다.
export type AppTableEditStatus = 'none' | 'added' | 'edited'

// 인라인 편집 행의 상태 필드명
export const EDIT_STATUS_FIELD = 'status'

// 인라인 편집 테이블 행의 공용 베이스. 도메인 row는 이걸 extends 한다.
// status는 생략 가능 — 응답 매퍼가 안 채워도 미편집('none')으로 취급된다.
// 'added'는 addRow가, 'edited'는 편집 시 AppTable이 자동으로 찍는다.
//
// [설계 의도] status는 AppTable 내부 상태가 아니라 "행 모델의 공유 계약"이다.
// 이 행들은 외부 불변 props가 아니라 useAppTableData/useAppTableEditing이 소유한 편집 작업본이며
// (필드 값도 updateField가 in-place로 변이한다), status를 row에 두는 이유는
// AppTable(상태 뱃지 렌더/토글)과 useAppTableEditing(saveCheckedRows에서 added/edited 선별,
// isNew 판정)이 같은 행 객체로 편집 상태를 공유해야 하기 때문이다.
// 따라서 status를 AppTable 내부 Map으로 숨기면 저장 로직이 편집 상태를 볼 수 없어 깨진다.
export interface AppTableEditableRow {
  id: number
  status?: AppTableEditStatus
}
