<template>
  <ContentSection :title="sectionTitle" class="line-list-table">
    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      :columns="columns"
      :data="visibleRows"
      :total="visibleRows.length"
      :loading="loading || treeLoading"
      :error="error"
      :selected-row-ids="selectedRowIds"
      hide-footer
      row-clickable
      :show-row-number="false"
      @row-click="handleRowClick"
    >
      <template #cell-name="{ row }">
        <span
          class="line-list-table__name"
          :style="{ paddingLeft: `${row.original.depth * 26}px` }"
        >
          <AppButton
            v-if="row.original.isGroup"
            variant="ghost"
            icon
            :width="18"
            :aria-label="row.original.expanded ? '접기' : '펼치기'"
            @click.stop="toggleGroup(row.original.id)"
          >
            <Icon
              :name="row.original.expanded ? 'expand_more' : 'chevron_right'"
              :size="16"
              color="var(--color-neutral-gray-700)"
            />
          </AppButton>
          <span
            v-else-if="row.original.parentId !== undefined"
            class="line-list-table__spacer"
            aria-hidden="true"
          />
          <Typography variant="label-md-r" color="var(--color-neutral-black)" ellipsis>
            {{ row.original.name }}
          </Typography>
        </span>
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { MapNodeTreeItem } from '@/apis/mapNodes/mapNodeApi'
import { AppButton, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { STATUS_PARAM_DIAG_TYPE } from '@/constants/diagType'

// 스테이션 탭은 호기를, 유닛 탭은 설비를 선택한다.
export type LineNodeType = 'MAINLINE' | 'SUBLINE' | 'STATION' | 'UNIT'
// 트리 계층 노드 타입
type TreeNodeType = 'MAINLINE' | 'SUBLINE' | 'STATION' | 'EQUIPMENT'

export interface LineNodeRow {
  id: number
  name: string
  nodeType: TreeNodeType
  parentId?: number
  depth: number // 트리 깊이 (0부터) — 들여쓰기용
  isGroup: boolean
  expanded: boolean
  buttonNodes: ButtonNode[]
}

interface ButtonNode {
  id: number
  name: string
}

const props = defineProps<{
  nodeType: LineNodeType
  selectedNodeId?: number
  tree: MapNodeTreeItem[]
  treeLoading?: boolean
}>()

const emit = defineEmits<{
  'update:selectedNodeId': [nodeId: number]
  'select-node': [node: LineNodeRow]
}>()

// 탭별 섹션 제목
const LINE_NODE_LABELS: Record<LineNodeType, string> = {
  MAINLINE: '메인라인 목록',
  SUBLINE: '설비 목록',
  STATION: '호기 목록',
  UNIT: '설비 목록',
}
// 탭별로 펼쳐 보여줄 계층 경로 (앞쪽은 그룹, 마지막이 선택 대상 leaf)
const NODE_TYPE_PATH: Record<LineNodeType, TreeNodeType[]> = {
  MAINLINE: ['MAINLINE'],
  SUBLINE: ['MAINLINE', 'SUBLINE'],
  STATION: ['MAINLINE', 'SUBLINE', 'STATION'],
  UNIT: ['MAINLINE', 'SUBLINE', 'STATION', 'EQUIPMENT'],
}

const expandedGroupIds = ref<Set<number>>(new Set())
const sectionTitle = computed(() => LINE_NODE_LABELS[props.nodeType])
// 메인라인-서브라인 그룹 구조를 유지해야 해 정렬은 지원하지 않는다.
const columns: AppTableColumn<LineNodeRow>[] = [
  { id: 'name', accessorKey: 'name', header: '라인명', enableSorting: false },
]
const selectedRowIds = computed(() =>
  props.selectedNodeId === undefined ? [] : [props.selectedNodeId],
)

const { rows, loading, error, page, pageSize } = useAppTableData<LineNodeRow>(
  async () => {
    if (props.tree.length === 0) {
      return { data: [], total: 0 }
    }

    // 메인라인부터 계층 경로를 따라 펼친다 (마지막 계층만 선택 가능한 leaf)
    const expandedIds = new Set<number>()
    const treeRows = buildTreeRows(
      collectMainLines(props.tree),
      NODE_TYPE_PATH[props.nodeType],
      0,
      expandedIds,
    )
    expandedGroupIds.value = expandedIds

    return { data: treeRows, total: treeRows.length }
  },
  {
    initialPageSize: 1000,
    refreshOnSearch: false,
    refreshDeps: () => [props.tree, props.nodeType],
  },
)

const rowById = computed(() => new Map(rows.value.map((row) => [row.id, row])))

// 모든 조상 그룹이 펼쳐져 있어야 표시 (메인라인>서브라인>스테이션 중첩 그룹 대응)
function isRowVisible(row: LineNodeRow): boolean {
  if (row.parentId === undefined) return true
  if (!expandedGroupIds.value.has(row.parentId)) return false

  const parent = rowById.value.get(row.parentId)
  return parent ? isRowVisible(parent) : true
}

const visibleRows = computed(() =>
  rows.value.filter(isRowVisible).map((row) => ({
    ...row,
    expanded: row.isGroup && expandedGroupIds.value.has(row.id),
  })),
)

watch(
  rows,
  (lineRows) => {
    const selectableRows = lineRows.filter((row) => !row.isGroup)

    if (selectableRows.length === 0) {
      return
    }

    const selectedRow =
      selectableRows.find((row) => row.id === props.selectedNodeId) ?? selectableRows[0]
    selectRow(selectedRow)
  },
  { immediate: true },
)

function handleRowClick(row: LineNodeRow): void {
  if (row.isGroup) {
    toggleGroup(row.id)
    return
  }

  selectRow(row)
}

function selectRow(row: LineNodeRow): void {
  emit('update:selectedNodeId', row.id)
  emit('select-node', row)
}

function toggleGroup(id: number): void {
  const nextIds = new Set(expandedGroupIds.value)

  if (nextIds.has(id)) {
    nextIds.delete(id)
  } else {
    nextIds.add(id)
  }

  expandedGroupIds.value = nextIds
}

function collectMainLines(nodes: MapNodeTreeItem[]): MapNodeTreeItem[] {
  return nodes.flatMap((node) => [
    ...(node.nodeType === 'MAINLINE' ? [node] : []),
    ...collectMainLines(node.children ?? []),
  ])
}

// 계층 경로(path)를 따라 노드를 펼쳐 행 목록으로 만든다. 마지막 계층은 leaf, 나머지는 그룹.
function buildTreeRows(
  nodes: MapNodeTreeItem[],
  path: TreeNodeType[],
  depth: number,
  expandedIds: Set<number>,
  parentId?: number,
): LineNodeRow[] {
  const currentType = path[depth]
  const isLeaf = depth === path.length - 1

  // 유닛 탭은 UNIT 구분값을 생략하고 호기 아래에 설비명을 표시한다.
  const currentNodes =
    currentType === 'EQUIPMENT'
      ? collectEquipmentNodes(nodes)
      : nodes.filter((node) => node.nodeType === currentType)

  return currentNodes.flatMap((node) => {
    if (isLeaf) {
      return [mapTreeItemToRow(node, currentType, false, depth, parentId)]
    }

    expandedIds.add(node.id)
    return [
      mapTreeItemToRow(node, currentType, true, depth, parentId),
      ...buildTreeRows(node.children ?? [], path, depth + 1, expandedIds, node.id),
    ]
  })
}

function collectEquipmentNodes(nodes: MapNodeTreeItem[]): MapNodeTreeItem[] {
  return nodes.flatMap((node) => {
    if (node.nodeType === 'EQUIPMENT') return [node]
    if (node.nodeType === 'UNIT') return collectEquipmentNodes(node.children ?? [])
    return []
  })
}

function mapTreeItemToRow(
  item: MapNodeTreeItem,
  nodeType: TreeNodeType,
  isGroup: boolean,
  depth: number,
  parentId?: number,
): LineNodeRow {
  return {
    id: item.id,
    name: item.name,
    nodeType,
    parentId,
    depth,
    isGroup,
    expanded: false,
    buttonNodes: isGroup ? [] : createButtonNodes(item, nodeType),
  }
}

// 호기의 버튼은 설비 목록, 설비의 버튼은 상태 파라미터(STP) 센서 목록이다.
function createButtonNodes(item: MapNodeTreeItem, nodeType: TreeNodeType): ButtonNode[] {
  const children = item.children ?? []
  if (nodeType === 'STATION') {
    return children
      .filter((child) => child.nodeType === 'UNIT')
      .map((unit) => ({
        id: unit.id,
        name:
          collectEquipmentNodes(unit.children ?? [])
            .map((equipment) => equipment.name)
            .join(' · ') || unit.name,
      }))
  }
  const buttonChildren =
    nodeType === 'EQUIPMENT'
      ? children.filter(
          (child) => child.nodeType === 'SENSOR' && child.diagTypeCode === STATUS_PARAM_DIAG_TYPE,
        )
      : children

  return buttonChildren.map((child) => ({ id: child.id, name: child.name }))
}
</script>

<style scoped lang="scss">
.line-list-table {
  min-width: 0;
  min-height: 0;

  &__name {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    max-width: 100%;
  }

  // leaf 행을 그룹 토글 아이콘 폭만큼 밀어 이름을 정렬
  &__spacer {
    flex: 0 0 auto;
    width: 18px;
  }
}
</style>
