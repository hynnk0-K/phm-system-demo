<template>
  <div
    class="data-table"
    :class="{
      'data-table--fit-width': fitWidth,
      'data-table--auto-height': autoHeight,
    }"
  >
    <div class="data-table__scroll">
      <table class="data-table__table">
        <colgroup>
          <col v-if="selectable" class="data-table__col data-table__col--selection" />
          <col v-if="showRowNumber" class="data-table__col data-table__col--row-number" />
          <col
            v-for="(_, colIdx) in columns"
            :key="colIdx"
            class="data-table__col"
            :class="{ 'data-table__col--fill': columns.length === 1 }"
          />
        </colgroup>
        <thead class="data-table__thead">
          <tr v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <th v-if="selectable" class="data-table__th data-table__th--selection" scope="col">
              <AppCheckbox
                v-if="!hideSelectAll"
                :model-value="isAllRowsChecked"
                :indeterminate="isSomeRowsChecked"
                :disabled="loading || selectableRowIds.length === 0"
                aria-label="전체 선택"
                @update:model-value="toggleAllChecks"
              />
            </th>
            <th v-if="showRowNumber" class="data-table__th data-table__th--row-number" scope="col">
              {{ rowNumberLabel }}
            </th>
            <th
              v-for="header in headerGroup.headers"
              :key="header.id"
              class="data-table__th"
              :class="{ 'data-table__th--sortable': header.column.getCanSort() }"
              :style="getColumnStyle(header.column.id)"
              @click="header.column.getToggleSortingHandler()?.($event)"
            >
              <template v-if="!header.isPlaceholder">
                <slot :name="`header-${header.column.id}`" :header="header">
                  <div class="data-table__th-content">
                    <FlexRender
                      :render="header.column.columnDef.header"
                      :props="header.getContext()"
                    />
                    <Icon
                      v-if="header.column.getCanSort()"
                      class="data-table__sort-icon"
                      :name="
                        header.column.getIsSorted() === 'asc'
                          ? 'arrow_upward'
                          : header.column.getIsSorted() === 'desc'
                            ? 'arrow_downward'
                            : 'swap_vert'
                      "
                      :size="16"
                      :color="
                        header.column.getIsSorted()
                          ? 'var(--color-primary-500)'
                          : 'var(--color-neutral-gray-500)'
                      "
                    />
                  </div>
                </slot>
              </template>
              <!-- 헤더 오른쪽 끝을 드래그해 컬럼 너비를 바꾼다. 정렬 클릭과 겹치지 않게 이벤트 전파를 막는다. -->
              <span
                v-if="resizableColumns"
                class="data-table__resize-handle"
                aria-hidden="true"
                @pointerdown.stop.prevent="startColumnResize($event, header.column.id)"
                @click.stop
              />
            </th>
          </tr>
        </thead>
        <tbody :class="{ 'data-table__tbody--reloading': isReloading }">
          <template v-if="isInitialLoading">
            <tr v-for="i in pageSize" :key="`skel-${i}`" class="data-table__tr">
              <td v-if="selectable" class="data-table__td data-table__td--selection">
                <el-skeleton-item variant="text" />
              </td>
              <td v-if="showRowNumber" class="data-table__td data-table__td--row-number">
                <el-skeleton-item variant="text" />
              </td>
              <td v-for="(_, colIdx) in columns" :key="colIdx" class="data-table__td">
                <el-skeleton-item variant="text" />
              </td>
            </tr>
          </template>

          <template v-else-if="rows.length > 0">
            <tr
              v-for="(row, rowIndex) in rows"
              v-show="isRowVisible?.(row.original) ?? true"
              :key="row.id"
              class="data-table__tr"
              :class="{
                'data-table__tr--clickable': rowClickable,
                'data-table__tr--selected': isSelectedRow(row.original),
                'data-table__tr--highlighted': isHighlightedRow(row.original),
              }"
              @click="emit('row-click', row.original)"
              @dblclick="emit('row-dblclick', row.original, $event)"
            >
              <td
                v-if="selectable && resolveSelectionRowSpan(rowIndex) > 0"
                class="data-table__td data-table__td--selection"
                :rowspan="resolveSelectionRowSpan(rowIndex)"
                @click.stop
              >
                <!-- 체크할 수 없는 행(예: 트리의 그룹 행)은 체크박스 없이 자리만 차지한다. -->
                <AppCheckbox
                  v-if="isRowCheckable(row.original)"
                  :model-value="isSelectionGroupChecked(rowIndex)"
                  :indeterminate="isSelectionGroupIndeterminate(rowIndex)"
                  :disabled="selectionGroupRowIds(rowIndex).length === 0"
                  :aria-label="resolveRowSelectionLabel(row.original)"
                  @update:model-value="() => toggleSelectionGroup(rowIndex)"
                />
              </td>
              <td v-if="showRowNumber" class="data-table__td data-table__td--row-number">
                {{ rowNumber(rowIndex) }}
              </td>
              <template v-for="cell in row.getVisibleCells()" :key="cell.id">
                <td
                  v-if="
                    getCellRowSpan(cell.column.id, rowIndex) > 0 &&
                    getCellColSpan(cell.column.id, rowIndex) > 0
                  "
                  class="data-table__td"
                  :class="{
                    'data-table__td--last-column': cell.column.id === lastColumnId,
                  }"
                  :rowspan="getCellRowSpan(cell.column.id, rowIndex)"
                  :colspan="getCellColSpan(cell.column.id, rowIndex)"
                >
                  <slot :name="`cell-${cell.column.id}`" :row="row" :cell="cell">
                    <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
                  </slot>
                </td>
              </template>
            </tr>
          </template>

          <tr v-else>
            <td :colspan="columnCount" class="data-table__td data-table__td--empty">
              <div v-if="error" class="data-table__state">
                <Icon name="error_outline" :size="32" color="var(--color-neutral-gray-500)" />
                <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
                  {{ errorText }}
                </Typography>
              </div>
              <slot v-else name="empty">
                <Typography variant="body-md-r">{{ emptyText }}</Typography>
              </slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="!hideFooter" class="data-table__footer">
      <DataTableFooter
        :page="page"
        :page-size="pageSize"
        :page-size-options="pageSizeOptions"
        :total="total"
        :disabled="loading"
        @update:page="(value: number) => emit('update:page', value)"
        @update:page-size="(value: number) => emit('update:page-size', value)"
      />
    </div>
  </div>
</template>

<script setup lang="ts" generic="TData extends object">
import {
  type ColumnDef,
  FlexRender,
  getCoreRowModel,
  getSortedRowModel,
  type SortingState,
  useVueTable,
} from '@tanstack/vue-table'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { AppCheckbox, Icon, Typography } from '@/components/app'

import DataTableFooter from './DataTableFooter.vue'
import {
  type DataTableColumn,
  type DataTableSort,
  DEFAULT_PAGE_SIZE_OPTIONS,
  type RowSpanResolver,
} from './types'
import { type DataTableRowId, resolveRowId as resolveRowIdShared } from './utils'

interface DataTableProps {
  columns: DataTableColumn<TData>[]
  data: TData[]
  total: number
  page: number
  pageSize: number
  sort?: DataTableSort[]
  pageSizeOptions?: number[]
  loading?: boolean
  selectable?: boolean
  /** 헤더의 전체 선택 체크박스를 감춘다. (선택 개수 상한이 있는 표) */
  hideSelectAll?: boolean
  /** 행별 체크 가능 여부. 미지정이면 모든 행을 체크할 수 있다. */
  isRowSelectable?: (row: TData) => boolean
  rowClickable?: boolean
  hideFooter?: boolean
  fitWidth?: boolean
  /** 헤더 오른쪽 끝을 마우스로 드래그해 컬럼 너비를 조절할 수 있게 한다. */
  resizableColumns?: boolean
  /** 남는 높이를 채우지 않고 내용 높이만큼만 차지한다. (통계·요약처럼 행 수가 고정된 표) */
  autoHeight?: boolean
  /** 맨 앞에 순번 컬럼을 표시한다. 번호는 현재 페이지 오프셋을 반영한다. */
  showRowNumber?: boolean
  /** 순번 컬럼 헤더 라벨 */
  rowNumberLabel?: string
  emptyText?: string
  /** 조회 실패 여부. true면 emptyText 대신 errorText를 노출한다. */
  error?: boolean
  errorText?: string
  /** 행 선택(예: 목록 포커스) — 배경 하이라이트만, 체크박스와 별개 */
  selectedRowIds?: DataTableRowId[]
  /** 특정 행을 강조한다(예: 다른 화면에서 넘어온 기준 데이터). 선택 상태와 별개다. */
  highlightedRowIds?: DataTableRowId[]
  /** 체크박스 선택 상태 */
  checkedRowIds?: DataTableRowId[]
  getRowId?: (row: TData) => DataTableRowId | undefined
  isRowVisible?: (row: TData) => boolean
  getRowSelectionLabel?: (row: TData) => string
  /** 체크박스 셀을 연속 행 단위로 병합한다. 병합된 그룹은 체크박스 1개로 함께 토글된다. */
  getSelectionRowSpan?: RowSpanResolver<TData>
}

const props = withDefaults(defineProps<DataTableProps>(), {
  sort: undefined,
  pageSizeOptions: () => DEFAULT_PAGE_SIZE_OPTIONS,
  loading: false,
  selectable: false,
  hideSelectAll: false,
  isRowSelectable: undefined,
  rowClickable: false,
  hideFooter: false,
  fitWidth: false,
  resizableColumns: false,
  autoHeight: false,
  showRowNumber: false,
  rowNumberLabel: 'No',
  emptyText: '데이터가 없습니다.',
  error: false,
  errorText: '데이터를 불러오지 못했습니다.',
  selectedRowIds: () => [],
  highlightedRowIds: () => [],
  checkedRowIds: () => [],
  getRowId: undefined,
  isRowVisible: undefined,
  getRowSelectionLabel: undefined,
  getSelectionRowSpan: undefined,
})

const emit = defineEmits<{
  'update:page': [page: number]
  'update:page-size': [pageSize: number]
  'update:sort': [sort: DataTableSort[]]
  'update:checked-row-ids': [checkedRowIds: DataTableRowId[]]
  'row-click': [row: TData]
  'row-dblclick': [row: TData, event: MouseEvent]
}>()

// 조회를 한 번이라도 끝냈는지. "아직 안 불러옴"과 "불러왔는데 0건"을 구분하기 위해 추적한다.
const hasLoadedOnce = ref(false)
watch(
  () => props.loading,
  (loading, prevLoading) => {
    if (prevLoading && !loading) {
      hasLoadedOnce.value = true
    }
  },
)

// 스켈레톤은 최초 조회에만 띄운다.
const isInitialLoading = computed(() => props.loading && !hasLoadedOnce.value)
const isReloading = computed(() => props.loading && hasLoadedOnce.value)

// sort prop 이 바인딩되면(= undefined 가 아니면) 정렬을 부모가 소유한다.
const isSortControlled = computed(() => props.sort !== undefined)
const internalSorting = ref<SortingState>([])

const tanstackColumns = computed((): ColumnDef<TData>[] =>
  props.columns.map(({ width, sortField: _sortField, ...col }) => {
    return {
      ...col,
      ...(width !== undefined ? { size: width } : {}),
    } as ColumnDef<TData>
  }),
)

function resolveColumnId(column: DataTableColumn<TData>): string | undefined {
  const accessorKey = 'accessorKey' in column ? column.accessorKey : undefined
  return column.id ?? (typeof accessorKey === 'string' ? accessorKey : undefined)
}

// 컬럼 id → 정렬 필드명 (sortField 미지정 시 컬럼 id를 그대로 쓴다)
const sortFieldByColumnId = computed(() => {
  const fields = new Map<string, string>()
  props.columns.forEach((column) => {
    const id = resolveColumnId(column)
    if (id) fields.set(id, column.sortField ?? id)
  })
  return fields
})

// 정렬 필드명 → 컬럼 id (sortingState 복원용 역매핑)
const columnIdBySortField = computed(() => {
  const ids = new Map<string, string>()
  sortFieldByColumnId.value.forEach((field, id) => ids.set(field, id))
  return ids
})

// 부모가 준 정렬 필드를 다시 컬럼 id로 되돌려 헤더 아이콘 상태를 맞춘다.
const sortingState = computed<SortingState>(() => {
  if (!isSortControlled.value) {
    return internalSorting.value
  }

  return (props.sort ?? []).map((sort) => ({
    id: columnIdBySortField.value.get(sort.field) ?? sort.field,
    desc: sort.order === 'desc',
  }))
})

const userColumnWidths = computed(() => {
  const widths = new Map<string, number>()
  props.columns.forEach((col) => {
    if (col.width === undefined) return
    const id = resolveColumnId(col)
    if (id) widths.set(id, col.width)
  })
  return widths
})

// 마우스로 조절한 컬럼 너비. 지정 너비(column.width)보다 우선한다.
const MIN_RESIZED_COLUMN_WIDTH = 40
const resizedColumnWidths = ref(new Map<string, number>())
let stopColumnResize: (() => void) | undefined

function getColumnStyle(columnId: string): Record<string, string> | undefined {
  const width = resizedColumnWidths.value.get(columnId) ?? userColumnWidths.value.get(columnId)
  return width === undefined ? undefined : { width: `${width}px`, minWidth: `${width}px` }
}

function startColumnResize(event: PointerEvent, columnId: string): void {
  const th = (event.currentTarget as HTMLElement | null)?.closest('th')
  if (!th) return

  const startX = event.clientX
  const startWidth = th.getBoundingClientRect().width

  const handleMove = (moveEvent: PointerEvent) => {
    const nextWidth = Math.max(
      MIN_RESIZED_COLUMN_WIDTH,
      Math.round(startWidth + moveEvent.clientX - startX),
    )
    resizedColumnWidths.value = new Map(resizedColumnWidths.value).set(columnId, nextWidth)
  }
  const handleUp = () => stopColumnResize?.()

  stopColumnResize = () => {
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', handleUp)
    document.body.style.removeProperty('cursor')
    stopColumnResize = undefined
  }
  window.addEventListener('pointermove', handleMove)
  window.addEventListener('pointerup', handleUp)
  // 드래그 중에는 커서가 핸들 밖으로 나가도 리사이즈 커서를 유지한다.
  document.body.style.cursor = 'col-resize'
}

onBeforeUnmount(() => stopColumnResize?.())

const table = useVueTable({
  get data() {
    return props.data
  },
  get columns() {
    return tanstackColumns.value
  },
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  manualPagination: true,
  // 부모가 정렬을 소유하면 행 정렬을 내부에서 하지 않는다(서버가 전체 데이터 기준으로 정렬해 내려줌).
  get manualSorting() {
    return isSortControlled.value
  },
  get pageCount() {
    return Math.ceil(props.total / props.pageSize)
  },
  state: {
    get sorting() {
      return sortingState.value
    },
  },
  // 헤더를 클릭할 때마다 정렬 조건을 누적
  enableMultiSort: true,
  isMultiSortEvent: () => true,
  onSortingChange: (updater) => {
    const nextSorting = typeof updater === 'function' ? updater(sortingState.value) : updater

    if (!isSortControlled.value) {
      internalSorting.value = nextSorting
      return
    }

    emit(
      'update:sort',
      nextSorting.map((sort) => ({
        field: sortFieldByColumnId.value.get(sort.id) ?? sort.id,
        order: sort.desc ? 'desc' : 'asc',
      })),
    )
  },
})

const rows = computed(() => table.getRowModel().rows)
const rowOriginals = computed(() => rows.value.map((row) => row.original))
const columnCount = computed(
  () => props.columns.length + (props.selectable ? 1 : 0) + (props.showRowNumber ? 1 : 0),
)

// 현재 페이지 오프셋을 반영한 순번 (1부터)
function rowNumber(rowIndex: number): number {
  return (props.page - 1) * props.pageSize + rowIndex + 1
}
const lastColumnId = computed(() => getColumnId(props.columns[props.columns.length - 1]))
const selectedRowIdSet = computed(() => new Set(props.selectedRowIds))
const highlightedRowIdSet = computed(() => new Set(props.highlightedRowIds))
const checkedRowIdSet = computed(() => new Set(props.checkedRowIds))
const selectableRowIds = computed(() =>
  props.data.filter(isRowCheckable).map(resolveRowId).filter(isDataTableRowId),
)
const isAllRowsChecked = computed(
  () =>
    selectableRowIds.value.length > 0 &&
    selectableRowIds.value.every((id) => checkedRowIdSet.value.has(id)),
)
const isSomeRowsChecked = computed(
  () =>
    selectableRowIds.value.some((id) => checkedRowIdSet.value.has(id)) && !isAllRowsChecked.value,
)

function isDataTableRowId(value: DataTableRowId | undefined): value is DataTableRowId {
  return value !== undefined
}

function isRowCheckable(row: TData): boolean {
  return props.isRowSelectable?.(row) ?? true
}

function resolveRowId(row: TData): DataTableRowId | undefined {
  return resolveRowIdShared(row, props.getRowId)
}

function isSelectedRow(row: TData): boolean {
  const id = resolveRowId(row)

  return id !== undefined && selectedRowIdSet.value.has(id)
}

function isHighlightedRow(row: TData): boolean {
  const id = resolveRowId(row)

  return id !== undefined && highlightedRowIdSet.value.has(id)
}

function resolveRowSelectionLabel(row: TData): string {
  return props.getRowSelectionLabel?.(row) ?? '행 체크'
}

// 체크박스 셀의 rowspan. getSelectionRowSpan 미지정 시 행마다 1(기존 동작).
function resolveSelectionRowSpan(rowIndex: number): number {
  const row = rowOriginals.value[rowIndex]

  if (!row || !props.getSelectionRowSpan) {
    return 1
  }

  return props.getSelectionRowSpan({ row, rowIndex, rows: rowOriginals.value })
}

// rowspan으로 병합된 체크박스 1개가 함께 토글하는 행 id 묶음.
function selectionGroupRowIds(rowIndex: number): DataTableRowId[] {
  const span = Math.max(resolveSelectionRowSpan(rowIndex), 1)

  return rowOriginals.value
    .slice(rowIndex, rowIndex + span)
    .filter(isRowCheckable)
    .map(resolveRowId)
    .filter(isDataTableRowId)
}

function isSelectionGroupChecked(rowIndex: number): boolean {
  const ids = selectionGroupRowIds(rowIndex)

  return ids.length > 0 && ids.every((id) => checkedRowIdSet.value.has(id))
}

function isSelectionGroupIndeterminate(rowIndex: number): boolean {
  const ids = selectionGroupRowIds(rowIndex)

  return ids.some((id) => checkedRowIdSet.value.has(id)) && !isSelectionGroupChecked(rowIndex)
}

function getCellRowSpan(columnId: string, rowIndex: number): number {
  const row = rowOriginals.value[rowIndex]
  const column = props.columns.find((item) => getColumnId(item) === columnId)

  if (!row || !column?.getCellRowSpan) {
    return 1
  }

  return column.getCellRowSpan({
    row,
    rowIndex,
    rows: rowOriginals.value,
  })
}

function getCellColSpan(columnId: string, rowIndex: number): number {
  const row = rowOriginals.value[rowIndex]
  const column = props.columns.find((item) => getColumnId(item) === columnId)

  if (!row || !column?.getCellColSpan) {
    return 1
  }

  return column.getCellColSpan({
    row,
    rowIndex,
    rows: rowOriginals.value,
  })
}

function getColumnId(column: DataTableColumn<TData>): string | undefined {
  const columnRecord = column as { id?: string; accessorKey?: string | number }

  if (columnRecord.id) {
    return columnRecord.id
  }

  return typeof columnRecord.accessorKey === 'string' ? columnRecord.accessorKey : undefined
}

function toggleSelectionGroup(rowIndex: number): void {
  const ids = selectionGroupRowIds(rowIndex)

  if (ids.length === 0) {
    return
  }

  const next = new Set(props.checkedRowIds)
  const allChecked = ids.every((id) => next.has(id))

  ids.forEach((id) => {
    if (allChecked) {
      next.delete(id)
    } else {
      next.add(id)
    }
  })

  emit('update:checked-row-ids', [...next])
}

function toggleAllChecks(): void {
  const next = new Set(props.checkedRowIds)

  if (isAllRowsChecked.value) {
    selectableRowIds.value.forEach((id) => next.delete(id))
  } else {
    selectableRowIds.value.forEach((id) => next.add(id))
  }

  emit('update:checked-row-ids', [...next])
}
</script>

<style scoped lang="scss">
.data-table {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  border: 1px solid var(--color-neutral-gray-300);
  border-radius: 8px;
  overflow: hidden;

  &--auto-height {
    flex: 0 0 auto;

    .data-table__scroll {
      flex: 0 0 auto;
    }

    // 행 하나 높이만 차지하도록 빈 상태의 세로 여백을 줄인다.
    .data-table__td--empty {
      padding: 8px 12px;
    }
  }

  &__scroll {
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
    overflow: auto;
    background: var(--color-secondary-navy-200);
  }

  &__table {
    width: max-content;
    min-width: 100%;
    border-collapse: collapse;
    background: var(--color-neutral-white);
    table-layout: auto;
  }

  &--fit-width {
    .data-table__scroll {
      overflow-x: hidden;
    }

    .data-table__table {
      width: 100%;
      table-layout: fixed;
    }
  }

  &__col {
    &--selection {
      width: 32px;
      min-width: 32px;
      max-width: 32px;
    }

    &--row-number {
      width: 58px;
      min-width: 58px;
      max-width: 58px;
    }

    &--fill {
      width: 100%;
    }
  }

  &__thead {
    background: var(--color-secondary-navy-300);
  }

  &__th {
    @include typography('body-md-b');
    position: sticky;
    top: 0;
    z-index: 1;
    box-sizing: border-box;
    height: 30px;
    padding: 0 8px;
    line-height: 18px;
    text-align: left;
    color: var(--color-neutral-black);
    background: var(--color-secondary-navy-300);
    border-bottom: 1px solid var(--color-neutral-gray-300);
    white-space: nowrap;
    vertical-align: middle;
    user-select: none;

    // 셀 내부에 그려 축소 배율에서 가상요소의 소수점 경계가 잘리는 현상을 방지한다.
    &:not(:last-child) {
      box-shadow: inset -1px 0 var(--color-neutral-gray-300);
    }

    &--selection {
      box-sizing: border-box;
      width: 32px;
      min-width: 32px;
      max-width: 32px;
      padding: 4px;
      text-align: center;
    }

    &--sortable {
      cursor: pointer;

      &:hover {
        background: var(--color-secondary-navy-400);
      }
    }
  }

  // 컬럼 너비 조절 핸들 (resizableColumns). 헤더 오른쪽 경계선 위에 겹쳐 둔다.
  &__resize-handle {
    position: absolute;
    top: 0;
    right: 0;
    width: 6px;
    height: 100%;
    cursor: col-resize;

    &:hover {
      background: var(--color-primary-200);
    }
  }

  &__th-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    height: 100%;
  }

  &__sort-icon {
    flex-shrink: 0;
  }

  // 재조회 중에는 기존 행을 유지한 채 흐리게만 처리한다(스켈레톤 교체 시 컬럼 폭이 흔들려서).
  &__tbody--reloading {
    opacity: 0.5;
    pointer-events: none;
    transition: opacity 120ms ease;
  }

  &__tr {
    .data-table__td {
      position: relative;
      border-bottom: 1px solid var(--color-neutral-gray-300);
    }

    // 마지막 행의 아래 선은 표 테두리(푸터가 있으면 푸터의 위 선)와 겹쳐 2px로 보인다.
    &:last-child .data-table__td {
      border-bottom: 0;
    }

    // 레이아웃 폭을 바꾸지 않고 셀 안쪽에 세로 구분선을 그린다.
    .data-table__td:not(.data-table__td--last-column) {
      box-shadow: inset -1px 0 var(--color-neutral-gray-300);
    }

    &:nth-child(even):not(.data-table__tr--selected):not(.data-table__tr--highlighted)
      .data-table__td {
      background: var(--color-neutral-gray-120);
    }

    &:hover:not(.data-table__tr--selected):not(.data-table__tr--highlighted) .data-table__td {
      background: var(--color-neutral-gray-120);
    }

    &--clickable {
      cursor: pointer;
    }

    &--highlighted .data-table__td {
      background: var(--color-system-warning-100);
    }

    &--selected .data-table__td {
      background: var(--color-primary-100);
    }

    &--selected:hover .data-table__td {
      background: var(--color-primary-100);
    }
  }

  &__td {
    @include typography('label-md-r');
    box-sizing: border-box;
    height: 40px;
    padding: 4px 8px;
    color: var(--color-neutral-black);
    background: var(--color-neutral-white);
    vertical-align: middle;
    transition: background 0.15s ease;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    &--empty {
      padding: 48px 12px;
      color: var(--color-neutral-gray-500);
      text-align: center;
      background: var(--color-secondary-navy-200);
    }

    &--selection {
      box-sizing: border-box;
      width: 32px;
      min-width: 32px;
      max-width: 32px;
      padding: 4px;
      text-align: center;
    }

    &--last-column {
      border-right: 0 !important;
    }
  }

  &__state {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    justify-content: center;
  }

  &__th--selection,
  &__td--selection {
    line-height: 0;
  }

  &__th--row-number,
  &__td--row-number {
    text-align: center;
  }

  &__footer {
    border-top: 1px solid var(--color-neutral-gray-300);
  }
}
</style>
