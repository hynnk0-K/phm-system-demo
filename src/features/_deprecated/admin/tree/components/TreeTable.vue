<template>
  <div class="tree-table-root">
    <ContentSurface :padding="16" class="tree-table-root__surface">
      <ContentSection title="트리 목록" class="tree-table">
        <template #header-left>
          <FilterChips :chips="filterChips" @remove="emit('remove-filter', $event)" />
        </template>

        <template #header-right>
          <AppButton variant="fill" size="sm" @click="openTreeSettings"> 설정 </AppButton>
        </template>

        <AppTable
          :columns="columns"
          :data="visibleRows"
          :loading="loading"
          hide-footer
          :get-row-id="(row) => row.id"
          @row-dblclick="handleRowDblclick"
        >
          <template #cell-name="{ row }">
            <span class="tree-name" :style="{ paddingLeft: `${row.original.depth * 20}px` }">
              <AppButton
                v-if="row.original.hasChildren"
                variant="ghost"
                icon
                :width="18"
                :aria-label="row.original.expanded ? '하위 트리 접기' : '하위 트리 펼치기'"
                @click.stop="toggleExpand(row.original.id)"
              >
                <Icon
                  :name="row.original.expanded ? 'expand_more' : 'chevron_right'"
                  :size="18"
                  color="var(--color-neutral-gray-700)"
                />
              </AppButton>
              <span v-else class="tree-name__spacer" />
              <span class="tree-name__label">{{ row.original.name }}</span>
            </span>
          </template>

          <template #cell-nodeType="{ row }">
            {{ nodeTypeLabel(row.original.nodeType) }}
          </template>

          <template #cell-isUse="{ row }">
            <AppSwitch
              :model-value="row.original.isUse"
              :aria-label="`${row.original.name} 사용여부`"
              disabled
            />
          </template>

          <template #cell-image="{ row }">
            <AppButton
              v-if="isStation(row.original)"
              size="sm"
              variant="line"
              tone="secondary"
              @click="handleImageSetting(row.original)"
            >
              이미지 설정
            </AppButton>
          </template>
        </AppTable>
      </ContentSection>
    </ContentSurface>

    <TreeImageSettingsModal
      v-model="isImageSettingsModalOpen"
      :station="selectedImageStation"
      @saved="fetchTree"
    />

    <TreeSettingsModal
      v-model="isTreeSettingsModalOpen"
      :tree="treeData"
      :node="editingNode"
      @saved="fetchTree"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, ref, watch } from 'vue'

import { getMapNodeTree, type MapNodeTreeItem } from '@/apis/mapNodes/mapNodeApi'
import { AppButton, AppSwitch, Icon } from '@/components/app'
import FilterChips from '@/components/common/filter/FilterChips.vue'
import ContentSection from '@/components/common/layout/ContentSection.vue'
import ContentSurface from '@/components/common/layout/ContentSurface.vue'
import { AppTable, type AppTableColumn } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { type SearchFilterChip, searchSignalKey } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'

import type { TreeFilters } from './TreeFilter.vue'
import TreeImageSettingsModal from './TreeImageSettingsModal.vue'
import TreeSettingsModal from './TreeSettingsModal.vue'

interface TreeRow {
  id: number
  name: string
  nodeType: string
  code: string
  sortOrder: number | ''
  isUse: boolean
  status: string
  parentId?: number
  parentName: string
  depth: number
  hasChildren: boolean
  expanded: boolean
}

const props = defineProps<{
  appliedFilters: TreeFilters
  filterChips: SearchFilterChip[]
}>()

const emit = defineEmits<{
  'remove-filter': [key: string]
}>()

const { getLabel: nodeTypeLabel } = useCodeOptions('MAP_NODE_TYPE')

const columns: AppTableColumn<TreeRow>[] = [
  { id: 'name', accessorKey: 'name', header: '트리명', width: 260 },
  { accessorKey: 'parentName', header: '상위트리', width: 140 },
  { id: 'nodeType', accessorKey: 'nodeType', header: '트리타입', width: 120 },
  { accessorKey: 'code', header: '트리코드', width: 120 },
  { accessorKey: 'sortOrder', header: '정렬순서', width: 100 },
  { id: 'isUse', accessorKey: 'isUse', header: '사용여부', width: 100 },
  { id: 'image', header: '스테이션 이미지 설정', width: 160 },
]

const treeData = ref<MapNodeTreeItem[]>([])
const loading = ref(false)
const isImageSettingsModalOpen = ref(false)
const isTreeSettingsModalOpen = ref(false)
const selectedImageStation = ref<TreeRow | null>(null)
// 트리설정 모달 편집 대상 노드 — null이면 신규 등록 모드.
const editingNode = ref<MapNodeTreeItem | null>(null)
// 펼쳐진 노드 id 집합. 데이터 로드 시 전체 펼침을 기본값으로 둔다.
const expandedIds = ref<Set<number>>(new Set())

// 부모명/노드 조회용 id → 노드 맵 (필터 전 원본 트리 기준)
const nodeById = computed(() => {
  const map = new Map<number, MapNodeTreeItem>()

  const walk = (nodes: MapNodeTreeItem[]): void => {
    nodes.forEach((node) => {
      map.set(node.id, node)
      walk(node.children ?? [])
    })
  }

  walk(treeData.value)

  return map
})

function collectIds(nodes: MapNodeTreeItem[]): number[] {
  return nodes.flatMap((node) => [node.id, ...collectIds(node.children ?? [])])
}

async function fetchTree(): Promise<void> {
  loading.value = true
  const result = await callApi(
    () =>
      getMapNodeTree({
        name: props.appliedFilters.treeName || undefined,
        nodeType: props.appliedFilters.treeType || undefined,
        code: props.appliedFilters.treeCode || undefined,
        isUse: props.appliedFilters.isUse ? props.appliedFilters.isUse === 'true' : undefined,
      }),
    {
      errorToast: { text: '트리 목록을 불러오지 못했습니다.' },
    },
  )
  loading.value = false

  treeData.value = result ?? []
  expandedIds.value = new Set(collectIds(treeData.value))
}

onMounted(fetchTree)

// 검색 신호 구독 (검색 조건이 직전과 같아도 항상 재조회)
const searchSignal = inject(searchSignalKey, null)
if (searchSignal) {
  watch(searchSignal, fetchTree)
}

function resolveParentName(node: MapNodeTreeItem): string {
  if (node.parentId === undefined || node.parentId === null) {
    return '없음'
  }

  return nodeById.value.get(node.parentId)?.name ?? '없음'
}

function toRow(node: MapNodeTreeItem, depth: number, hasChildren: boolean): TreeRow {
  return {
    id: node.id,
    name: node.name,
    nodeType: node.nodeType ?? '',
    code: node.code ?? '',
    sortOrder: node.sortOrder ?? '',
    isUse: node.isUse ?? false,
    status: node.status ?? '',
    parentId: node.parentId,
    parentName: resolveParentName(node),
    depth,
    hasChildren,
    expanded: expandedIds.value.has(node.id),
  }
}

// 펼쳐진 노드만 평탄화한 표시용 행 목록
const visibleRows = computed(() => {
  const rows: TreeRow[] = []

  const flatten = (nodes: MapNodeTreeItem[], depth: number): void => {
    for (const node of nodes) {
      const children = node.children ?? []
      const hasChildren = children.length > 0

      rows.push(toRow(node, depth, hasChildren))

      if (hasChildren && expandedIds.value.has(node.id)) {
        flatten(children, depth + 1)
      }
    }
  }

  flatten(treeData.value, 0)

  return rows
})

function toggleExpand(id: number): void {
  const next = new Set(expandedIds.value)

  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }

  expandedIds.value = next
}

// 트리타입(노드 타입 코드)이 "STATION"인 노드에만 이미지 설정 버튼을 노출한다.
function isStation(row: TreeRow): boolean {
  return row.nodeType === 'STATION'
}

function handleImageSetting(row: TreeRow): void {
  selectedImageStation.value = row
  isImageSettingsModalOpen.value = true
}

function openTreeSettings(): void {
  editingNode.value = null
  isTreeSettingsModalOpen.value = true
}

function handleRowDblclick(row: TreeRow): void {
  const node = nodeById.value.get(row.id)
  if (!node) return

  editingNode.value = node
  isTreeSettingsModalOpen.value = true
}
</script>

<style scoped lang="scss">
.tree-table-root {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;

  &__surface {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }
}

.tree-table {
  flex: 1 1 auto;
  min-height: 0;
}

.tree-name {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  &__spacer {
    display: inline-block;
    width: 18px;
    height: 18px;
  }

  &__label {
    min-width: 0;
  }
}
</style>
