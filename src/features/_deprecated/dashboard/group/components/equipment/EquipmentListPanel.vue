<template>
  <aside class="equipment-list-panel" aria-label="설비 목록">
    <EquipmentListFilter
      v-model:process="processFilter"
      v-model:status="statusFilter"
      :process-options="processOptions"
      :status-options="statusOptions"
    />

    <div class="equipment-list-panel__list">
      <EquipmentProcessGroupPanel
        v-for="process in visibleProcessGroups"
        :key="process.id"
        :process="process"
        @toggle-process="toggleProcess"
        @toggle-equipment="toggleEquipment"
      />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  type DetailEquipmentResponse,
  type DetailNodeResponse,
  type DetailSensorResponse,
  type EquipmentTreeResponse,
  getEquipmentTree,
} from '@/apis/dashboard/dashboardApi'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'

import EquipmentListFilter from './EquipmentListFilter.vue'
import EquipmentProcessGroupPanel from './EquipmentProcessGroupPanel.vue'
import type { EquipmentListItem, EquipmentListSensor, EquipmentProcessGroupData } from './types'

const props = withDefaults(
  defineProps<{
    nodeId?: number
  }>(),
  {
    nodeId: undefined,
  },
)

const processFilter = ref<number>()
const statusFilter = ref<string>()
const processGroups = ref<EquipmentProcessGroupData[]>([])

// equipment-tree 응답의 직계 자식(SUBLINE)을 공정 필터 옵션으로 사용
const processOptions = computed(() =>
  processGroups.value.map((process) => ({ label: process.name, value: process.id })),
)

// 공통코드 HEALTH_STATUS 를 상태 필터 옵션으로 사용
const { options: statusOptions } = useCodeOptions('HEALTH_STATUS')

// 공정 / 상태 필터 적용 (클라이언트 필터링)
const visibleProcessGroups = computed<EquipmentProcessGroupData[]>(() => {
  const byProcess =
    processFilter.value === undefined
      ? processGroups.value
      : processGroups.value.filter((process) => process.id === processFilter.value)

  if (statusFilter.value === undefined) return byProcess

  return byProcess
    .map((process) => ({
      ...process,
      equipments: process.equipments.filter((eq) => eq.status === statusFilter.value),
    }))
    .filter((process) => process.equipments.length > 0)
})

function collectEquipments(node: DetailNodeResponse): DetailEquipmentResponse[] {
  const directEquipments = node.equipments ?? []
  const children = (node.children as DetailNodeResponse[] | undefined) ?? []
  return [...directEquipments, ...children.flatMap(collectEquipments)]
}

function mapSensor(sensor: DetailSensorResponse): EquipmentListSensor {
  return {
    id: sensor.id ?? 0,
    name: sensor.nameKo ?? sensor.nameEn ?? sensor.tagName ?? '',
    diagnosisType: sensor.diagTypeCode ?? '',
    status: normalizeHealthStatus(sensor.status),
  }
}

function mapEquipment(equipment: DetailEquipmentResponse): EquipmentListItem {
  return {
    id: equipment.id ?? 0,
    code: equipment.code,
    name: equipment.nameKo ?? equipment.nameEn ?? equipment.code ?? '',
    status: normalizeHealthStatus(equipment.status),
    expanded: false,
    sensors: (equipment.sensors ?? []).map(mapSensor),
  }
}

function mapTreeToProcessGroups(tree: EquipmentTreeResponse): EquipmentProcessGroupData[] {
  const directChildren = tree.children ?? []
  return directChildren.map((node, index) => ({
    id: node.nodeId ?? index,
    name: node.nodeName ?? node.nodeCode ?? `그룹 ${index + 1}`,
    expanded: true,
    equipments: collectEquipments(node).map(mapEquipment),
  }))
}

async function fetchEquipmentTree(nodeId: number | undefined): Promise<void> {
  if (nodeId === undefined) {
    processGroups.value = []
    return
  }

  const result = await callApi(() => getEquipmentTree(nodeId), {
    errorToast: { text: '설비 목록을 불러오지 못했습니다.' },
  })
  if (!result) return

  processGroups.value = mapTreeToProcessGroups(result)
}

watch(
  () => props.nodeId,
  async (nodeId) => {
    // 그룹이 바뀔 때마다 필터 초기화
    processFilter.value = undefined
    statusFilter.value = undefined
    await fetchEquipmentTree(nodeId)
  },
  { immediate: true },
)

useAutoRefresh(() => fetchEquipmentTree(props.nodeId))

function toggleProcess(processId: number): void {
  const process = processGroups.value.find((item) => item.id === processId)

  if (process) {
    process.expanded = !process.expanded
  }
}

function toggleEquipment(processId: number, equipmentId: number): void {
  const process = processGroups.value.find((item) => item.id === processId)
  const equipment = process?.equipments.find((item) => item.id === equipmentId)

  if (equipment && equipment.sensors.length > 0) {
    equipment.expanded = !equipment.expanded
  }
}
</script>

<style scoped lang="scss">
.equipment-list-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background-color: var(--color-neutral-white);
  border-left: 1px solid var(--color-neutral-gray-300);

  &__list {
    flex: 1 1 auto;
    min-height: 0;
    padding: 8px;
    overflow: auto;
  }
}
</style>
