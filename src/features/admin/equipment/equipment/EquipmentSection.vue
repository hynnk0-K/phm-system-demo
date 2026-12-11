<template>
  <ContentSection title="설비 목록" class="equipment-section">
    <template #header-right>
      <AppButton
        class="equipment-section__action-button"
        size="sm"
        variant="ghost"
        @click="() => addRow()"
      >
        <span class="equipment-section__button-content">
          추가
          <Icon name="add" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="equipment-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!hasCheckedRows"
        @click="handleDelete"
      >
        <span class="equipment-section__button-content">
          삭제
          <Icon name="delete" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="equipment-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!hasCheckedRows"
        @click="handleSave"
      >
        <span class="equipment-section__button-content">
          저장
          <Icon name="save" :size="16" color="currentColor" />
        </span>
      </AppButton>
    </template>

    <AppTable
      ref="tableRef"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
      :columns="columns"
      :data="treeRows"
      :total="total"
      :loading="loading || treeLoading"
      :error="error"
      selectable
      row-clickable
      editable
      edit-status
      hide-footer
      :is-row-selectable="(row) => !row.groupKey"
      :is-row-editable="(row) => !row.groupKey"
      :get-row-id="(row) => row.groupKey ?? row.id"
      :selected-row-ids="selectedEquipmentId ? [selectedEquipmentId] : []"
      @row-click="handleRowClick"
    >
      <template #cell-mainlineName="{ row }">
        <Typography
          v-if="row.original.groupKey || row.original.nodeId == null"
          variant="label-md-r"
        >
          {{ row.original.mainlineName }}
        </Typography>
      </template>
      <template #cell-sublineName="{ row }">
        <Typography
          v-if="row.original.groupKey || row.original.nodeId == null"
          variant="label-md-r"
        >
          {{ row.original.sublineName }}
        </Typography>
      </template>
      <template #cell-stationName="{ row }">
        <!-- 호기 줄은 접기·펼치기 없이 호기명만 보여준다(설비는 항상 펼쳐 둔다). -->
        <Typography v-if="row.original.groupKey" variant="label-md-r">
          {{ row.original.stationName }}
        </Typography>
        <Typography
          v-else-if="row.original.id <= 0 || row.original.nodeId == null"
          variant="label-md-r"
        >
          {{ row.original.stationName }}
        </Typography>
      </template>
      <template #edit-cell-mainlineName="{ row }">
        <AppTreeSelect
          :model-value="row.original.mainLineId"
          :data="mainLineTreeNodes"
          node-key="id"
          label-key="name"
          leaf-only
          full-width
          empty-text="메인라인이 없습니다."
          @select="(node) => handleMainLineSelect(row.original, node)"
        />
      </template>

      <template #edit-cell-sublineName="{ row }">
        <AppTreeSelect
          :model-value="row.original.subLineId"
          :data="getSubLineTreeNodes(row.original)"
          node-key="id"
          label-key="name"
          leaf-only
          full-width
          :disabled="row.original.mainLineId == null"
          :empty-text="
            row.original.mainLineId == null ? '메인라인을 먼저 선택하세요.' : '설비가 없습니다.'
          "
          @select="(node) => handleSubLineSelect(row.original, node)"
        />
      </template>

      <template #edit-cell-stationName="{ row }">
        <AppTreeSelect
          :model-value="row.original.nodeId"
          :data="getStationNodes(row.original)"
          node-key="id"
          label-key="name"
          leaf-only
          full-width
          :disabled="row.original.subLineId == null"
          :empty-text="
            row.original.subLineId == null ? '설비를 먼저 선택하세요.' : '스테이션이 없습니다.'
          "
          @select="(node) => handleStationSelect(row.original, node)"
        />
      </template>

      <template #edit-cell-nameKo="{ row }">
        <AppInput
          :model-value="row.original.nameKo"
          size="sm"
          full-width
          placeholder="입력"
          :error="hasFieldError(row.original, 'nameKo')"
          error-message=""
          @update:model-value="(value) => updateField(row.original, 'nameKo', value)"
        />
      </template>

      <template #edit-cell-unitName="{ row }">
        <AppTreeSelect
          :model-value="row.original.unitName"
          :data="getUnitOptions(row.original)"
          node-key="name"
          label-key="name"
          leaf-only
          full-width
          :disabled="row.original.nodeId == null"
          empty-text="유닛이 없습니다."
          @update:model-value="
            (value) => updateField(row.original, 'unitName', typeof value === 'string' ? value : '')
          "
        />
      </template>

      <template #edit-cell-description="{ row }">
        <AppInput
          :model-value="row.original.description"
          size="sm"
          full-width
          placeholder="입력"
          @update:model-value="(value) => updateField(row.original, 'description', value)"
        />
      </template>

      <template #edit-cell-equipmentNo="{ row }">
        <Typography
          class="equipment-section__equipment-no-link"
          variant="label-md-r"
          color="var(--color-primary-500)"
          line-height="16px"
          ellipsis
          link
          @click.stop="openEquipmentConnectionModal(row.original)"
        >
          {{ row.original.equipmentNo || '선택' }}
        </Typography>
      </template>

      <template #cell-equipmentStatus="{ row }">
        <span>
          <AppChip
            v-if="!row.original.groupKey"
            :variant="row.original.equipmentStatus"
            :label="getStatusLabel(row.original.equipmentStatus)"
          />
        </span>
      </template>

      <template #cell-image="{ row }">
        <AppButton
          v-if="!row.original.groupKey"
          size="sm"
          tone="primary"
          variant="line"
          :disabled="row.original.id <= 0"
          @click.stop="openImageSettingsModal(row.original)"
        >
          설정
        </AppButton>
      </template>

      <template #cell-manual="{ row }">
        <Typography
          v-if="row.original.manualFileName"
          class="equipment-section__manual-link"
          variant="label-md-r"
          color="var(--color-primary-500)"
          line-height="16px"
          ellipsis
          link
          @click.stop="openManualSettingsModal(row.original)"
        >
          {{ row.original.manualFileName }}
        </Typography>
        <AppButton
          v-else-if="!row.original.groupKey"
          size="sm"
          tone="primary"
          variant="line"
          :disabled="row.original.id <= 0"
          @click.stop="openManualSettingsModal(row.original)"
        >
          업로드
        </AppButton>
      </template>
    </AppTable>

    <ConnectionModal
      v-model="isEquipmentConnectionModalOpen"
      :selected-equipment-no="equipmentConnectionTargetRow?.equipmentNo"
      @select="handleEquipmentConnectionSelect"
      @closed="equipmentConnectionTargetRow = undefined"
    />

    <ImageSettingsModal
      v-model="isImageSettingsModalOpen"
      :equipment="imageSettingsTarget"
      @closed="imageSettingsTarget = null"
    />

    <ManualSettingsModal
      v-model="isManualSettingsModalOpen"
      :equipment="manualSettingsTarget"
      @closed="manualSettingsTarget = null"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'

import {
  createEquipment,
  deleteEquipments,
  type EquipmentRequest,
  type EquipmentResponse,
  getEquipmentList,
  updateEquipment,
} from '@/apis/equipments/equipmentApi'
import { getMapNodeTree, type MapNodeTreeItem } from '@/apis/mapNodes/mapNodeApi'
import { AppButton, AppChip, AppInput, AppTreeSelect, Icon, Typography } from '@/components/app'
import type { AppTreeSelectNode } from '@/components/app/AppTreeSelect.vue'
import { ContentSection } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { type HealthStatus, normalizeHealthStatus } from '@/constants/healthStatus'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'
import { callApi } from '@/utils/api/callApi'
import { optionalText, toFilterId } from '@/utils/convert'
import { formatDate, toIsoDateTime } from '@/utils/date'

import ConnectionModal, { type ErpEquipmentSelection } from './ConnectionModal.vue'
import type { EquipmentFilters } from './EquipmentFilter.vue'
import ImageSettingsModal from './ImageSettingsModal.vue'
import ManualSettingsModal from './ManualSettingsModal.vue'

interface EquipmentRow extends AppTableEditableRow {
  groupKey?: string
  nodeId: number | undefined
  mainLineId: number | undefined
  subLineId: number | undefined
  mainlineName: string
  sublineName: string
  stationName: string
  unitName: string
  nameKo: string
  nameEn: string
  description: string
  equipmentNo: string
  // 등록된 매뉴얼 파일명. 값이 있으면 링크로, 없으면 업로드 버튼으로 표시 (읽기 전용)
  manualFileName: string
  // 설비번호로 연결된 ERP 자산 기준 표시값 (읽기 전용)
  equipmentCode: string
  erpAcquisitionDate: string
  erpAcquisitionAmt: string
  erpCurrencyCd: string
  equipmentStatus: HealthStatus
  // 저장 시 그대로 다시 보내야 하는 필드
  installedAt: string
  functionLocation: string
  location: string
  isTraining: boolean
  isUse: boolean
  equipmentInfoJson: string
}

const props = defineProps<{
  appliedFilters: EquipmentFilters
}>()

const selectedEquipmentId = defineModel<number>('selectedEquipmentId')
// 호기 헤더는 상단 필터와 같은 "설비 등록 트리" 캐시(includeEquipment=false, hasEquipment=true)로 만든다.
// 필터가 이미 받았거나 다른 화면에서 받아 둔 경우 다시 요청하지 않는다.
const mapNodeTreeStore = useMapNodeTreeStore()
const headerTree = computed(() => mapNodeTreeStore.getTree(false, true))
const headerNodeById = computed(() => {
  const map = new Map<number, MapNodeTreeItem>()
  walkNodes(headerTree.value, (node) => map.set(node.id, node))
  return map
})
// 설비가 등록된 호기(트리 순서). 이 순서대로 호기 줄을 만들고 그 아래에 설비를 붙인다.
const equipmentStations = computed(() => {
  const stations: MapNodeTreeItem[] = []
  walkNodes(headerTree.value, (node) => {
    if (node.nodeType === 'STATION') stations.push(node)
  })
  return stations
})
// 호기 헤더용 트리를 받는 중인지. 설비 조회 로딩과 합쳐 표 스켈레톤에 쓴다.
const treeLoading = ref(false)

const tableRef = useTemplateRef<AppTableRef<EquipmentRow>>('tableRef')
const nodeNameMap = ref<Map<number, string>>(new Map())
const mainLineTreeNodes = ref<AppTreeSelectNode[]>([])
const subLineTreeNodesByMainLineId = ref<Map<number, AppTreeSelectNode[]>>(new Map())
const mainLineIdBySubLineId = ref<Map<number, number>>(new Map())
const subLineIdByStationId = ref<Map<number, number>>(new Map())
const stationIdByNodeId = ref<Map<number, number>>(new Map())
const stationNodesBySubLineId = ref<Map<number, MapNodeTreeItem[]>>(new Map())
const isEquipmentConnectionModalOpen = ref(false)
const equipmentConnectionTargetRow = ref<EquipmentRow>()
const isImageSettingsModalOpen = ref(false)
const imageSettingsTarget = ref<{ id: number; name: string } | null>(null)
const isManualSettingsModalOpen = ref(false)
const manualSettingsTarget = ref<{ id: number; name: string } | null>(null)

// 설비상태(공통코드 HEALTH_STATUS) 코드값 → 표시 라벨
const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')

onMounted(async () => {
  // 설비를 호기별로 묶으려면 전체 트리(유닛 → 호기)가 있어야 하므로 두 트리를 받은 뒤 조회한다.
  await Promise.all([loadNodeTree(), loadHeaderTree()])
  await refresh()
})

// 호기 헤더용 트리. 받는 동안 표 스켈레톤을 보여준다.
async function loadHeaderTree(force = false): Promise<void> {
  treeLoading.value = true
  await mapNodeTreeStore.loadMapNodeTree(false, true, force)
  treeLoading.value = false
}

// 편집 행 드롭다운(메인라인·서브라인·호기·유닛)과 설비 행의 소속 계산에 쓰는 전체 트리
async function loadNodeTree(): Promise<void> {
  const tree = await callApi(() => getMapNodeTree(), {
    errorToast: { text: '맵 노드 정보를 불러오지 못했습니다.' },
  })
  if (!tree) return

  // 스테이션명 컬럼 표시용: nodeId → 노드명
  const nameMap = new Map<number, string>()
  walkNodes(tree, (node) => {
    nameMap.set(node.id, node.name)
  })
  nodeNameMap.value = nameMap

  const nextMainLineIdBySubLineId = new Map<number, number>()
  const nextSubLineTreeNodesByMainLineId = new Map<number, AppTreeSelectNode[]>()
  const nextSubLineIdByStationId = new Map<number, number>()
  const nextStationNodesBySubLineId = new Map<number, MapNodeTreeItem[]>()
  const nextStationIdByNodeId = new Map<number, number>()
  walkNodes(tree, (node) => {
    if (node.nodeType === 'MAINLINE') {
      nextSubLineTreeNodesByMainLineId.set(node.id, toSubLineTreeNodesForMainLine(tree, node.id))
    }

    if (node.nodeType === 'SUBLINE' && node.parentId != null) {
      nextMainLineIdBySubLineId.set(node.id, node.parentId)
    }

    if (node.nodeType !== 'STATION' || node.parentId == null) return

    nextSubLineIdByStationId.set(node.id, node.parentId)
    nextStationIdByNodeId.set(node.id, node.id)
    walkNodes(node.children ?? [], (child) => {
      if (child.nodeType === 'UNIT') nextStationIdByNodeId.set(child.id, node.id)
    })
    const stationNodes = nextStationNodesBySubLineId.get(node.parentId) ?? []
    stationNodes.push(node)
    nextStationNodesBySubLineId.set(node.parentId, stationNodes)
  })
  mainLineTreeNodes.value = toTreeNodes(tree, 'MAINLINE')
  subLineTreeNodesByMainLineId.value = nextSubLineTreeNodesByMainLineId
  mainLineIdBySubLineId.value = nextMainLineIdBySubLineId
  subLineIdByStationId.value = nextSubLineIdByStationId
  stationIdByNodeId.value = nextStationIdByNodeId
  stationNodesBySubLineId.value = nextStationNodesBySubLineId
}

function walkNodes(nodes: MapNodeTreeItem[], visit: (node: MapNodeTreeItem) => void): void {
  for (const node of nodes) {
    visit(node)
    if (node.children?.length) walkNodes(node.children, visit)
  }
}

function toTreeNodes(nodes: MapNodeTreeItem[], targetNodeType: string): AppTreeSelectNode[] {
  return nodes.flatMap((node) => {
    if (node.nodeType === targetNodeType) {
      return [{ id: node.id, name: node.name }]
    }

    const children = toTreeNodes(node.children ?? [], targetNodeType)
    if (children.length === 0) return []

    return [{ id: node.id, name: node.name, children }]
  })
}

function toSubLineTreeNodesForMainLine(
  nodes: MapNodeTreeItem[],
  mainLineId: number,
): AppTreeSelectNode[] {
  return nodes.flatMap((node) => {
    if (node.nodeType === 'MAINLINE' && node.id === mainLineId) {
      return [
        { id: node.id, name: node.name, children: toTreeNodes(node.children ?? [], 'SUBLINE') },
      ]
    }

    const children = toSubLineTreeNodesForMainLine(node.children ?? [], mainLineId)
    if (children.length === 0) return []

    return [{ id: node.id, name: node.name, children }]
  })
}

const nodeFilterParams = computed(() => {
  const f = props.appliedFilters
  return {
    mainlineId: toFilterId(f.mainLine),
    sublineId: toFilterId(f.subLine),
    stationId: toFilterId(f.station),
    unitId: toFilterId(f.unit),
  }
})

const columns: AppTableColumn<EquipmentRow>[] = [
  { accessorKey: 'mainlineName', header: '메인라인', width: 150 },
  { accessorKey: 'sublineName', header: '설비', width: 150 },
  { id: 'stationName', accessorKey: 'stationName', header: '호기명', width: 150 },
  { accessorKey: 'unitName', header: '유닛', width: 110 },
  { id: 'nameKo', accessorKey: 'nameKo', header: '설비명', width: 140 },
  { id: 'description', accessorKey: 'description', header: '설명', width: 160 },
  { id: 'equipmentNo', accessorKey: 'equipmentNo', header: '설비번호', width: 110 },
  { accessorKey: 'equipmentCode', header: '설비유형', width: 110 },
  { accessorKey: 'erpAcquisitionDate', header: '취득일', width: 110 },
  { accessorKey: 'erpAcquisitionAmt', header: '취득가액', width: 120 },
  { accessorKey: 'erpCurrencyCd', header: '단위', width: 70 },
  { accessorKey: 'equipmentStatus', header: '설비상태', width: 100, enableSorting: false },
  { id: 'image', accessorKey: 'image', header: '설비이미지', width: 80, enableSorting: false },
  { id: 'manual', accessorKey: 'manual', header: '매뉴얼', width: 100, enableSorting: false },
]

// 모든 호기를 펼친 상태로 보여주므로, 검색 조건에 맞는 설비를 한 번에 모두 조회한다.
// (2026-12-09 회의: 호기 접기·펼치기 없이 기본 전체 펼침. 첫 조회가 호기별 지연 조회보다 느리다.)
const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<EquipmentRow>(
    async ({ sort }) => {
      const items = await fetchAllEquipments(sort)
      if (!items) return

      // 설비의 호기는 전체 트리(유닛 → 호기)로 찾으므로 onMounted에서 트리를 먼저 받아 둔다.
      const data = items.map(mapResponseToRow)
      return { data, total: data.length }
    },
    { immediate: false },
  )

const EQUIPMENT_PAGE_SIZE = 200

// 검색 조건(메인라인·서브라인·호기·유닛)에 맞는 설비 전체.
// 첫 페이지로 전체 건수를 알아낸 뒤, 나머지 페이지는 한꺼번에 요청해 기다리는 시간을 줄인다.
async function fetchAllEquipments(
  sort: string[] | undefined,
): Promise<EquipmentResponse[] | undefined> {
  return callApi(
    async () => {
      const params = {
        size: EQUIPMENT_PAGE_SIZE,
        sort: sort ?? ['id,asc'],
        ...nodeFilterParams.value,
      }
      const first = await getEquipmentList({ ...params, page: 0 })
      const pageCount = Math.ceil(first.total / EQUIPMENT_PAGE_SIZE)
      const rest = await Promise.all(
        Array.from({ length: Math.max(pageCount - 1, 0) }, (_, index) =>
          getEquipmentList({ ...params, page: index + 1 }),
        ),
      )
      return [first, ...rest].flatMap((result) => result.data)
    },
    { errorToast: { text: '설비 목록을 불러오지 못했습니다.' } },
  )
}

function toStationGroupKey(stationId: number): string {
  return `station-${stationId}`
}

function stationGroupKey(row: EquipmentRow): string | undefined {
  return row.nodeId === undefined ? undefined : toStationGroupKey(row.nodeId)
}

// 검색 조건(메인라인·서브라인·호기·유닛)에 맞는 호기만 헤더로 보여준다.
const filteredStations = computed(() => {
  const { mainlineId, sublineId, stationId, unitId } = nodeFilterParams.value
  const unitStationId = unitId === undefined ? undefined : stationIdByNodeId.value.get(unitId)

  return equipmentStations.value.filter((station) => {
    // 헤더용 캐시 트리의 부모 관계로 판단한다. (전체 트리를 기다리지 않음)
    const stationSubLineId = station.parentId ?? undefined
    const stationMainLineId =
      stationSubLineId === undefined
        ? undefined
        : (headerNodeById.value.get(stationSubLineId)?.parentId ?? undefined)

    if (mainlineId !== undefined && stationMainLineId !== mainlineId) return false
    if (sublineId !== undefined && stationSubLineId !== sublineId) return false
    if (stationId !== undefined && station.id !== stationId) return false
    if (unitStationId !== undefined && station.id !== unitStationId) return false
    return true
  })
})

// 헤더의 메인라인·서브라인 이름도 헤더용 캐시 트리에서 찾는다.
function createStationHeader(station: MapNodeTreeItem): EquipmentRow {
  const subLine = station.parentId == null ? undefined : headerNodeById.value.get(station.parentId)
  const mainLine =
    subLine?.parentId == null ? undefined : headerNodeById.value.get(subLine.parentId)

  return {
    ...mapResponseToRow({ id: 0, nameKo: '', nameEn: '', isTraining: false }),
    groupKey: toStationGroupKey(station.id),
    nodeId: station.id,
    mainlineName: mainLine?.name ?? '',
    sublineName: subLine?.name ?? '',
    stationName: station.name,
  }
}

// 호기 줄은 트리에서 만들고, 그 아래에 그 호기 설비 행을 붙인다.
const treeRows = computed<EquipmentRow[]>(() => {
  const childrenByKey = new Map<string, EquipmentRow[]>()
  const ungrouped: EquipmentRow[] = []
  for (const row of rows.value) {
    const key = stationGroupKey(row)
    // 새 행은 편집 중 소속이 바뀌어도 항상 보이도록 맨 앞에 둔다.
    if (!key || row.id <= 0) {
      ungrouped.push(row)
      continue
    }
    childrenByKey.set(key, [...(childrenByKey.get(key) ?? []), row])
  }

  return [
    ...ungrouped,
    ...filteredStations.value.flatMap((station) => {
      const key = toStationGroupKey(station.id)
      return [createStationHeader(station), ...(childrenByKey.get(key) ?? [])]
    }),
  ]
})

function mapResponseToRow(item: EquipmentResponse): EquipmentRow {
  // 기존 응답의 nodeId가 UNIT을 가리켜도 편집·저장에는 상위 호기 ID를 사용한다.
  const stationId =
    item.stationNodeId ?? (item.nodeId ? stationIdByNodeId.value.get(item.nodeId) : undefined)
  const subLineId = stationId ? subLineIdByStationId.value.get(stationId) : undefined
  const mainLineId = subLineId ? mainLineIdBySubLineId.value.get(subLineId) : undefined

  return {
    id: item.id ?? 0,
    nodeId: stationId,
    mainLineId,
    subLineId,
    mainlineName:
      item.mainlineName ?? (mainLineId ? (nodeNameMap.value.get(mainLineId) ?? '') : ''),
    sublineName: item.sublineName ?? (subLineId ? (nodeNameMap.value.get(subLineId) ?? '') : ''),
    stationName: item.stationName ?? '',
    unitName: item.unitName ?? '',
    nameKo: item.nameKo ?? '',
    nameEn: item.nameEn ?? '',
    description: item.description ?? '',
    equipmentNo: item.equipmentNo ?? '',
    manualFileName: item.manualOriginalName ?? '',
    equipmentCode: item.equipmentCode ?? '',
    erpAcquisitionDate: formatDate(item.erpAcquisitionDate),
    erpAcquisitionAmt:
      item.erpAcquisitionAmt != null ? item.erpAcquisitionAmt.toLocaleString() : '',
    erpCurrencyCd: item.erpCurrencyCd ?? '',
    equipmentStatus: normalizeHealthStatus(item.status),
    installedAt: formatDate(item.installedAt),
    functionLocation: item.functionLocation ?? '',
    location: item.location ?? '',
    isTraining: item.isTraining ?? false,
    isUse: item.isUse ?? true,
    equipmentInfoJson: item.equipmentInfoJson ?? '',
  }
}

const { hasCheckedRows, updateField, addRow, deleteCheckedRows, saveCheckedRows, hasFieldError } =
  useAppTableEditing<EquipmentRow>({
    tableRef,
    rows,
    total,
    refresh: async () => {
      // 설비 생성 시 새 유닛·새 호기가 생길 수 있으므로 두 트리(드롭다운용·헤더용)를 다시 받은 뒤 재조회한다.
      await Promise.all([loadNodeTree(), loadHeaderTree(true)])
      await refresh()
    },
    createRow: () => mapResponseToRow({ id: 0, nameKo: '', nameEn: '', isTraining: false }),
  })

function toEquipmentRequest(row: EquipmentRow): EquipmentRequest {
  return {
    equipmentCode: optionalText(row.equipmentCode),
    nameKo: row.nameKo.trim(),
    nameEn: optionalText(row.nameEn),
    installedAt: toIsoDateTime(row.installedAt),
    equipmentNo: optionalText(row.equipmentNo),
    description: optionalText(row.description),
    functionLocation: optionalText(row.functionLocation),
    location: optionalText(row.location),
    isTraining: row.isTraining,
    nodeId: row.nodeId,
    unitName: optionalText(row.unitName),
    equipmentInfoJson: optionalText(row.equipmentInfoJson),
    isUse: row.isUse,
  }
}

async function handleDelete(): Promise<void> {
  const deleted = await deleteCheckedRows({ request: (ids) => deleteEquipments(ids) })
  if (deleted && selectedEquipmentId.value) {
    // 선택돼있던 설비가 삭제됐을 수 있으니 진단 패널 선택 해제
    selectedEquipmentId.value = undefined
  }
}

async function handleSave(): Promise<void> {
  await saveCheckedRows({
    requiredFields: ['nameKo'],
    toPayload: (row) => toEquipmentRequest(row),
    create: (payload) => createEquipment(payload),
    update: (id, payload) => updateEquipment(id, payload),
  })
}

function handleRowClick(row: EquipmentRow): void {
  if (row.groupKey || row.id <= 0) return
  selectedEquipmentId.value = row.id
}

function handleStationSelect(row: EquipmentRow, node: AppTreeSelectNode): void {
  const nodeId = node.id
  const nodeName = node.name

  if (typeof nodeId !== 'number' || typeof nodeName !== 'string') {
    return
  }

  if (row.nodeId !== nodeId) updateField(row, 'unitName', '')
  updateField(row, 'nodeId', nodeId)
  updateField(row, 'stationName', nodeName)
}

function getStationNodes(row: EquipmentRow): AppTreeSelectNode[] {
  if (row.subLineId == null) return []

  return (stationNodesBySubLineId.value.get(row.subLineId) ?? []).map((node) => ({
    id: node.id,
    name: node.name,
  }))
}

function getUnitOptions(row: EquipmentRow) {
  if (row.subLineId == null || row.nodeId == null) return []

  const station = stationNodesBySubLineId.value
    .get(row.subLineId)
    ?.find((node) => node.id === row.nodeId)

  return (station?.children ?? [])
    .filter((node) => node.nodeType === 'UNIT')
    .map((node) => ({ name: node.name }))
}

function getSubLineTreeNodes(row: EquipmentRow): AppTreeSelectNode[] {
  if (row.mainLineId == null) return []

  return subLineTreeNodesByMainLineId.value.get(row.mainLineId) ?? []
}

function handleMainLineSelect(row: EquipmentRow, node: AppTreeSelectNode): void {
  const mainLineId = node.id
  const mainLineName = node.name

  if (typeof mainLineId !== 'number' || typeof mainLineName !== 'string') {
    return
  }

  if (row.mainLineId !== mainLineId) {
    updateField(row, 'subLineId', undefined)
    updateField(row, 'sublineName', '')
    updateField(row, 'nodeId', undefined)
    updateField(row, 'stationName', '')
    updateField(row, 'unitName', '')
  }

  updateField(row, 'mainLineId', mainLineId)
  updateField(row, 'mainlineName', mainLineName)
}

function handleSubLineSelect(row: EquipmentRow, node: AppTreeSelectNode): void {
  const subLineId = node.id
  const subLineName = node.name

  if (typeof subLineId !== 'number' || typeof subLineName !== 'string') {
    return
  }

  if (row.subLineId !== subLineId) {
    updateField(row, 'nodeId', undefined)
    updateField(row, 'stationName', '')
    updateField(row, 'unitName', '')
  }

  const mainLineId = mainLineIdBySubLineId.value.get(subLineId)
  if (mainLineId != null) {
    updateField(row, 'mainLineId', mainLineId)
    updateField(row, 'mainlineName', nodeNameMap.value.get(mainLineId) ?? '')
  }

  updateField(row, 'subLineId', subLineId)
  updateField(row, 'sublineName', subLineName)
}

function openEquipmentConnectionModal(row: EquipmentRow): void {
  equipmentConnectionTargetRow.value = row
  isEquipmentConnectionModalOpen.value = true
}

function openImageSettingsModal(row: EquipmentRow): void {
  imageSettingsTarget.value = { id: row.id, name: row.nameKo }
  isImageSettingsModalOpen.value = true
}

function openManualSettingsModal(row: EquipmentRow): void {
  manualSettingsTarget.value = { id: row.id, name: row.nameKo }
  isManualSettingsModalOpen.value = true
}

function handleEquipmentConnectionSelect(equipment: ErpEquipmentSelection): void {
  const row = equipmentConnectionTargetRow.value

  if (row) {
    updateField(row, 'equipmentNo', equipment.equipmentNo)
    updateField(row, 'description', equipment.description)
    updateField(row, 'erpAcquisitionDate', equipment.acquisitionDate)
    updateField(row, 'erpAcquisitionAmt', equipment.acquisitionAmt)
    updateField(row, 'erpCurrencyCd', equipment.currencyCd)
    rows.value = [...rows.value]
  }

  equipmentConnectionTargetRow.value = undefined
}
</script>

<style scoped lang="scss">
.equipment-section {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;

  &__button-content {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__action-button.app-button--sm {
    padding-inline: 8px;
  }

  &__equipment-no-link,
  &__manual-link {
    vertical-align: middle;
  }
}
</style>
