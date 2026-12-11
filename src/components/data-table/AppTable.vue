<template>
  <DataTable
    :selected-row-ids="selectedRowIds"
    :checked-row-ids="resolvedCheckedRowIds"
    :page="resolvedPage"
    :page-size="resolvedPageSize"
    :sort="sort"
    :columns="resolvedColumns"
    :data="data"
    :total="total"
    :loading="loading"
    :selectable="selectable"
    :hide-select-all="hideSelectAll"
    :is-row-selectable="isRowSelectable"
    :is-row-visible="isRowVisible"
    :row-clickable="rowClickable"
    :hide-footer="hideFooter"
    :fit-width="fitWidth"
    :show-row-number="resolvedShowRowNumber"
    :row-number-label="rowNumberLabel"
    :empty-text="emptyText"
    :error="error"
    :error-text="errorText"
    :page-size-options="pageSizeOptions"
    :get-row-id="getRowId"
    :get-row-selection-label="getRowSelectionLabel"
    :get-selection-row-span="getSelectionRowSpan"
    @update:checked-row-ids="setCheckedRowIds"
    @update:page="handlePageUpdate"
    @update:page-size="handlePageSizeUpdate"
    @update:sort="handleSortUpdate"
    @row-click="emit('row-click', $event)"
    @row-dblclick="handleRowDblclick"
  >
    <template v-for="name in dataCellSlotNames" :key="name" #[name]="slotProps">
      <span
        v-if="shouldRenderEditCellSlot(name, slotProps)"
        class="app-table__edit-cell"
        @dblclick.stop
      >
        <slot :name="getEditCellSlotName(name)" v-bind="slotProps ?? {}" />
      </span>
      <slot v-else-if="hasCellSlot(name)" :name="name" v-bind="slotProps ?? {}" />
      <AppBadge
        v-else-if="shouldRenderEditStatusBadge(name, slotProps)"
        :variant="getEditStatusBadgeVariant(slotProps)"
        :label="getEditStatusBadgeLabel(slotProps)"
      />
      <span v-else-if="isEditStatusCell(name)" />
      <FlexRender
        v-else-if="slotProps?.cell"
        :render="slotProps.cell.column.columnDef.cell"
        :props="slotProps.cell.getContext()"
      />
    </template>

    <template v-for="name in headerSlotNames" :key="name" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>

    <template v-if="$slots.empty" #empty>
      <slot name="empty" />
    </template>
  </DataTable>
</template>

<script setup lang="ts" generic="TData extends object">
import { FlexRender } from '@tanstack/vue-table'
import { computed, ref, useSlots, watch } from 'vue'

import { AppBadge } from '@/components/app'

import DataTable from './DataTable.vue'
import {
  type AppTableColumn,
  type AppTableEditStatus,
  type DataTableSort,
  DEFAULT_PAGE_SIZE_OPTIONS,
  EDIT_STATUS_FIELD,
  type RowSpanResolver,
} from './types'
import { type DataTableRowId, resolveRowId } from './utils'

type MaybePromise<T> = T | Promise<T>
type AppTableEditStatusBadgeVariant = 'normal' | 'info'

const editStatusLabels: Record<AppTableEditStatus, string> = {
  added: '추가',
  edited: '수정',
  none: '',
}

const editStatusBadgeVariants: Record<
  Exclude<AppTableEditStatus, 'none'>,
  AppTableEditStatusBadgeVariant
> = {
  added: 'normal',
  edited: 'info',
}

interface DataTableCellSlotProps {
  row?: {
    original?: TData
  }
  cell?: {
    column: {
      columnDef: {
        cell: unknown
      }
    }
    getContext: () => unknown
  }
}

interface DeleteCheckedRowsParams<TData> {
  rowIds: DataTableRowId[]
  rows: TData[]
}

interface DeleteCheckedRowsOptions<TData> {
  onDelete?: (params: DeleteCheckedRowsParams<TData>) => MaybePromise<boolean | void>
}

const props = withDefaults(
  defineProps<{
    columns: AppTableColumn<TData>[]
    data?: TData[]
    total?: number
    loading?: boolean
    pageSizeOptions?: number[]
    initialPageSize?: number
    page?: number
    pageSize?: number
    /** 정렬 상태. v-model:sort 로 바인딩하면 전체 데이터 기준 정렬(서버 정렬)로 동작한다. */
    sort?: DataTableSort[]
    selectable?: boolean
    /** 헤더의 전체 선택 체크박스를 감춘다. (선택 개수 상한이 있는 표) */
    hideSelectAll?: boolean
    /** 행별 체크 가능 여부. 미지정이면 모든 행을 체크할 수 있다. */
    isRowSelectable?: (row: TData) => boolean
    /** 접힌 행도 데이터를 유지해 체크·편집 상태를 보존한다. */
    isRowVisible?: (row: TData) => boolean
    isRowEditable?: (row: TData) => boolean
    rowClickable?: boolean
    hideFooter?: boolean
    fitWidth?: boolean
    showRowNumber?: boolean
    rowNumberLabel?: string
    emptyText?: string
    error?: boolean
    errorText?: string
    selectedRowIds?: DataTableRowId[]
    checkedRowIds?: DataTableRowId[]
    editableRowIds?: DataTableRowId[]
    editable?: boolean
    checkOnEdit?: boolean
    editStatus?: boolean
    getRowId?: (row: TData) => DataTableRowId | undefined
    getEditableRowIds?: (row: TData, rows: TData[]) => DataTableRowId[]
    getRowSelectionLabel?: (row: TData) => string
    getSelectionRowSpan?: RowSpanResolver<TData>
  }>(),
  {
    data: () => [],
    total: 0,
    loading: false,
    pageSizeOptions: () => DEFAULT_PAGE_SIZE_OPTIONS,
    initialPageSize: 20,
    page: undefined,
    pageSize: undefined,
    sort: undefined,
    selectable: false,
    hideSelectAll: false,
    isRowSelectable: undefined,
    isRowVisible: undefined,
    isRowEditable: undefined,
    rowClickable: false,
    hideFooter: false,
    fitWidth: false,
    showRowNumber: undefined,
    rowNumberLabel: undefined,
    emptyText: undefined,
    error: false,
    errorText: undefined,
    selectedRowIds: () => [],
    checkedRowIds: undefined,
    editableRowIds: undefined,
    editable: false,
    checkOnEdit: true,
    editStatus: false,
    getRowId: undefined,
    getEditableRowIds: undefined,
    getRowSelectionLabel: undefined,
    getSelectionRowSpan: undefined,
  },
)

const emit = defineEmits<{
  'update:page': [page: number]
  'update:page-size': [pageSize: number]
  'update:sort': [sort: DataTableSort[]]
  'update:checked-row-ids': [checkedRowIds: DataTableRowId[]]
  'update:editable-row-ids': [editableRowIds: DataTableRowId[]]
  'row-click': [row: TData]
  'row-dblclick': [row: TData]
  'row-edit-activate': [row: TData]
  'row-edit-deactivate': [row: TData]
}>()

const slots = useSlots()

// 미지정 시 체크박스(selectable)가 없는 표는 기본적으로 순번 컬럼을 표시한다.
const resolvedShowRowNumber = computed(() => props.showRowNumber ?? !props.selectable)

const cellSlots = computed(() =>
  Object.fromEntries(Object.entries(slots).filter(([name]) => name.startsWith('cell-'))),
)
const editCellSlots = computed(() =>
  Object.fromEntries(Object.entries(slots).filter(([name]) => name.startsWith('edit-cell-'))),
)
// 헤더 커스텀 슬롯(header-*)을 DataTable로 그대로 전달한다.
const headerSlotNames = computed(() =>
  Object.keys(slots).filter((name) => name.startsWith('header-')),
)
// 호출부가 직접 상태 컬럼을 선언했는지 (커스텀 rowSpan 등 escape hatch)
const hasStatusColumn = computed(() =>
  props.columns.some((column) => column.id === EDIT_STATUS_FIELD),
)

// editStatus가 켜져 있고 호출부가 상태 컬럼을 직접 두지 않았으면 표준 상태 컬럼을 맨 앞에 자동 주입
const resolvedColumns = computed<AppTableColumn<TData>[]>(() => {
  if (!props.editStatus || hasStatusColumn.value) {
    return props.columns
  }

  return [{ id: EDIT_STATUS_FIELD, header: '상태', width: 78 }, ...props.columns]
})

const editStatusCellSlotNames = computed(() =>
  resolvedColumns.value.some((column) => column.id === EDIT_STATUS_FIELD)
    ? [`cell-${EDIT_STATUS_FIELD}`]
    : [],
)
const dataCellSlotNames = computed(() => [
  ...new Set([
    ...editStatusCellSlotNames.value,
    ...Object.keys(cellSlots.value),
    ...Object.keys(editCellSlots.value).map((name) => name.replace(/^edit-cell-/, 'cell-')),
  ]),
])

const internalPage = ref(1)
const internalPageSize = ref(props.initialPageSize)
const internalCheckedRowIds = ref<DataTableRowId[]>([])
const internalEditableRowIds = ref<DataTableRowId[]>([])
const changedRowIds = ref<DataTableRowId[]>([])
const isCheckedRowIdsControlled = computed(() => props.checkedRowIds !== undefined)
const isEditableRowIdsControlled = computed(() => props.editableRowIds !== undefined)
const isPageControlled = computed(() => props.page !== undefined)
const isPageSizeControlled = computed(() => props.pageSize !== undefined)
const resolvedPage = computed(() => props.page ?? internalPage.value)
const resolvedPageSize = computed(() => props.pageSize ?? internalPageSize.value)
const resolvedCheckedRowIds = computed(() => props.checkedRowIds ?? internalCheckedRowIds.value)
const resolvedEditableRowIds = computed(() => props.editableRowIds ?? internalEditableRowIds.value)
const checkedRows = computed(() => {
  const checkedIdSet = new Set(resolvedCheckedRowIds.value)

  return props.data.filter((row) => {
    const rowId = resolveRowId(row, props.getRowId)
    return rowId !== undefined && checkedIdSet.has(rowId)
  })
})
const hasCheckedRows = computed(() => resolvedCheckedRowIds.value.length > 0)

function handlePageUpdate(value: number): void {
  setPage(value)
  clearRowState()
}

// 정렬이 바뀌면 목록이 통째로 바뀌므로 체크/편집 상태를 초기화한다.
function handleSortUpdate(value: DataTableSort[]): void {
  emit('update:sort', value)
  clearRowState()
}

function handlePageSizeUpdate(value: number): void {
  setPageSize(value)
  if (!isPageControlled.value) {
    internalPage.value = 1
  }
  clearRowState()
}

function setPage(value: number): void {
  if (!isPageControlled.value) {
    internalPage.value = value
  }

  emit('update:page', value)
}

function setPageSize(value: number): void {
  if (!isPageSizeControlled.value) {
    internalPageSize.value = value
  }

  emit('update:page-size', value)
}

function setCheckedRowIds(checkedRowIds: DataTableRowId[]): void {
  if (!isCheckedRowIdsControlled.value) {
    internalCheckedRowIds.value = checkedRowIds
  }

  emit('update:checked-row-ids', checkedRowIds)
}

function getCheckedRows(): TData[] {
  return [...checkedRows.value]
}

function setRowsChecked(rowIds: DataTableRowId[]): void {
  const checkedRowIds = [...resolvedCheckedRowIds.value]

  rowIds.forEach((rowId) => {
    if (!checkedRowIds.includes(rowId)) {
      checkedRowIds.push(rowId)
    }
  })

  setCheckedRowIds(checkedRowIds)
}

function setRowsUnchecked(rowIds: DataTableRowId[]): void {
  const rowIdSet = new Set(rowIds)

  setCheckedRowIds(resolvedCheckedRowIds.value.filter((rowId) => !rowIdSet.has(rowId)))
}

function setEditableRowIds(editableRowIds: DataTableRowId[]): void {
  if (!isEditableRowIdsControlled.value) {
    internalEditableRowIds.value = editableRowIds
  }

  emit('update:editable-row-ids', editableRowIds)
}

function clearRowState(): void {
  setCheckedRowIds([])
  setEditableRowIds([])
  changedRowIds.value = []
}

watch(
  () => props.loading,
  (loading, prevLoading) => {
    if (prevLoading && !loading) {
      clearRowState()
    }
  },
)

async function deleteCheckedRows(options: DeleteCheckedRowsOptions<TData> = {}): Promise<boolean> {
  const rowIds = [...resolvedCheckedRowIds.value]

  if (rowIds.length === 0) {
    return false
  }

  const result = await options.onDelete?.({
    rowIds,
    rows: getCheckedRows(),
  })

  if (result === false) {
    return false
  }

  const rowIdSet = new Set(rowIds)

  setCheckedRowIds(resolvedCheckedRowIds.value.filter((rowId) => !rowIdSet.has(rowId)))
  setEditableRowIds(resolvedEditableRowIds.value.filter((rowId) => !rowIdSet.has(rowId)))
  changedRowIds.value = changedRowIds.value.filter((rowId) => !rowIdSet.has(rowId))

  return true
}

function isRowEditing(row: TData): boolean {
  const rowId = resolveRowId(row, props.getRowId)
  return rowId !== undefined && resolvedEditableRowIds.value.includes(rowId)
}

function resolveEditableRowIds(row: TData): DataTableRowId[] {
  const rowIds = props.getEditableRowIds?.(row, props.data)

  if (rowIds !== undefined && rowIds.length > 0) {
    return [...new Set(rowIds)]
  }

  const rowId = resolveRowId(row, props.getRowId)
  return rowId === undefined ? [] : [rowId]
}

function getRowsByIds(rowIds: DataTableRowId[]): TData[] {
  const rowIdSet = new Set(rowIds)

  return props.data.filter((item) => {
    const rowId = resolveRowId(item, props.getRowId)
    return rowId !== undefined && rowIdSet.has(rowId)
  })
}

function hasCellSlot(name: string): boolean {
  return cellSlots.value[name] !== undefined
}

function getEditCellSlotName(name: string): string {
  return name.replace(/^cell-/, 'edit-cell-')
}

function shouldRenderEditCellSlot(
  name: string,
  slotProps: DataTableCellSlotProps | undefined,
): boolean {
  const editCellSlotName = getEditCellSlotName(name)
  const row = slotProps?.row?.original

  return (
    editCellSlots.value[editCellSlotName] !== undefined && row !== undefined && isRowEditing(row)
  )
}

function getEditStatus(row: TData): AppTableEditStatus {
  const status = (row as Record<string, unknown>)[EDIT_STATUS_FIELD]

  return status === 'added' || status === 'edited' ? status : 'none'
}

// setEditStatus는 편집 플로우(activateRowEdit/deactivateRowEdit)에서만 호출되므로
// status 키가 없는 기존 행이면 여기서 주입한다.
// 행에 직접 쓰는 건 의도된 설계다. status는 AppTableEditableRow의 공유 계약 필드로,
// useAppTableEditing.saveCheckedRows가 같은 행 객체에서 읽어 저장 대상을 판정한다. (types.ts 참고)
function setEditStatus(row: TData, status: AppTableEditStatus): void {
  const rowRecord = row as Record<string, unknown>
  rowRecord[EDIT_STATUS_FIELD] = status
}

function shouldRenderEditStatusBadge(
  name: string,
  slotProps: DataTableCellSlotProps | undefined,
): slotProps is DataTableCellSlotProps & { row: { original: TData } } {
  const row = slotProps?.row?.original

  return name === `cell-${EDIT_STATUS_FIELD}` && row !== undefined && getEditStatus(row) !== 'none'
}

function isEditStatusCell(name: string): boolean {
  return name === `cell-${EDIT_STATUS_FIELD}`
}

function getEditStatusBadgeLabel(slotProps: DataTableCellSlotProps | undefined): string {
  const row = slotProps?.row?.original

  return row === undefined ? '' : editStatusLabels[getEditStatus(row)]
}

function getEditStatusBadgeVariant(
  slotProps: DataTableCellSlotProps | undefined,
): AppTableEditStatusBadgeVariant {
  const row = slotProps?.row?.original
  const status = row === undefined ? 'none' : getEditStatus(row)

  return status === 'none' ? 'info' : editStatusBadgeVariants[status]
}

function activateRowEdit(row: TData): void {
  const rowIds = resolveEditableRowIds(row)

  if (rowIds.length === 0) {
    return
  }

  const editableRowIds = [...resolvedEditableRowIds.value]

  rowIds.forEach((rowId) => {
    if (!editableRowIds.includes(rowId)) {
      editableRowIds.push(rowId)
    }
  })

  setEditableRowIds(editableRowIds)

  if (props.checkOnEdit) {
    setRowsChecked(rowIds)
  }

  getRowsByIds(rowIds).forEach((editableRow) => {
    if (getEditStatus(editableRow) === 'none') {
      setEditStatus(editableRow, 'edited')
    }
  })

  emit('row-edit-activate', row)
}

function markRowChangedAndActivateEdit(row: TData): void {
  const rowIds = resolveEditableRowIds(row)

  if (rowIds.length === 0) {
    return
  }

  const nextChangedRowIds = [...changedRowIds.value]

  rowIds.forEach((rowId) => {
    if (!nextChangedRowIds.includes(rowId)) {
      nextChangedRowIds.push(rowId)
    }
  })

  changedRowIds.value = nextChangedRowIds

  activateRowEdit(row)
}

function deactivateRowEdit(row: TData): void {
  const rowIds = resolveEditableRowIds(row)

  if (rowIds.length === 0) {
    return
  }

  const rowIdSet = new Set(rowIds)

  setEditableRowIds(
    resolvedEditableRowIds.value.filter((editableRowId) => !rowIdSet.has(editableRowId)),
  )

  if (!rowIds.some((rowId) => changedRowIds.value.includes(rowId))) {
    setRowsUnchecked(rowIds)
    getRowsByIds(rowIds).forEach((editableRow) => setEditStatus(editableRow, 'none'))
  }

  emit('row-edit-deactivate', row)
}

function toggleRowEdit(row: TData): void {
  if (isRowEditing(row)) {
    deactivateRowEdit(row)
    return
  }

  activateRowEdit(row)
}

// 행 안의 입력 요소(토글·체크박스·버튼·입력칸) 위 더블클릭은 수정 모드 전환으로 보지 않는다.
// 수정 중 토글을 빠르게 두 번 누르면 dblclick이 행까지 올라가 수정 모드가 꺼지고 토글이 비활성화되기 때문.
const INTERACTIVE_SELECTOR = 'button, input, select, textarea, .el-switch, .el-checkbox'

function handleRowDblclick(row: TData, event: MouseEvent): void {
  const fromControl =
    event.target instanceof Element && event.target.closest(INTERACTIVE_SELECTOR) !== null

  if (!fromControl && props.editable && (props.isRowEditable?.(row) ?? true)) {
    toggleRowEdit(row)
  }

  emit('row-dblclick', row)
}

defineExpose({
  hasCheckedRows,
  getCheckedRows,
  deleteCheckedRows,
  isRowEditing,
  markRowChangedAndActivateEdit,
  resetRowState: clearRowState,
})
</script>

<style scoped lang="scss">
.app-table__edit-cell {
  display: contents;
}
</style>
