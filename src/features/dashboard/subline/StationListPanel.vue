<template>
  <DiagnosisStatusTable
    :title="t('MACHINE_LIST', '호기 목록')"
    :item-label="t('MACHINE_NAME', '호기명')"
    resizable-item
    :rows="rows"
    :loading="loading"
    :selected-row-ids="selectedStationId === undefined ? [] : [selectedStationId]"
    row-clickable
    count-clickable
    @select="handleRowClick"
    @count-click="goToEquipmentDetail"
  />
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import {
  type DiagStatusCountResult,
  getSublineStationDiagStatus,
  type StationDiagStatusResult,
} from '@/apis/dashboard/dashboardApi'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { STATUS_PARAM_DIAG_TYPE } from '@/constants/diagType'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'
import { callApi } from '@/utils/api/callApi'
import { buildRouteQuery } from '@/utils/routeQuery'

import DiagnosisStatusTable, {
  type CountColumnKey,
  type CountGroupKey,
  type DiagnosisStatusRow,
  type StatusCounts,
} from '../components/DiagnosisStatusTable.vue'

interface StationListRow extends DiagnosisStatusRow {
  stationNodeId: number
}

const props = defineProps<{
  nodeId?: number
  selectedStationId?: number
}>()

const emit = defineEmits<{
  'update:selectedStationId': [stationId: number | undefined]
  'update:selectedEquipmentName': [equipmentName: string | undefined]
}>()

const ALARM_STATUS_BY_COLUMN: Partial<Record<CountColumnKey, string>> = {
  warn: 'warning',
  alert: 'alert',
  off: 'offline',
}

const { diagTypeOptions } = useDiagDataTypeOptions() // 진단타입 트리 로드(캐시)

const { t } = useI18n()
const router = useRouter()
const mapNodeTreeStore = useMapNodeTreeStore()

// 누른 그룹 → 진단타입 코드 (여러 개면 쉼표로 묶음)
function toDiagnosisType(group: CountGroupKey): string {
  if (group === 'status') return STATUS_PARAM_DIAG_TYPE // 'STP'
  // 예지보전 = STP를 뺀 나머지 진단타입 전부 (VM, ECM, PLCB ...)
  return diagTypeOptions()
    .map((option) => option.value)
    .filter((code) => code !== STATUS_PARAM_DIAG_TYPE)
    .join(',')
}

const loading = ref(false)
const rows = ref<StationListRow[]>([])

function toCounts(count?: DiagStatusCountResult): StatusCounts {
  return {
    sum: count?.totalCount ?? 0,
    nor: count?.normalCount ?? 0,
    warn: count?.warningCount ?? 0,
    alert: count?.alertCount ?? 0,
    off: count?.offlineCount ?? 0,
  }
}

// 호기별 집계는 stations 자체의 상태와 건수를 사용한다.
function toStationRows(stations: StationDiagStatusResult[]): StationListRow[] {
  return stations.map((station, index) => ({
    id: station.stationNodeId ?? 0,
    stationNodeId: station.stationNodeId ?? 0,
    no: index + 1,
    status: normalizeHealthStatus(station.stationStatus),
    itemName: station.stationName ?? '',
    counts: {
      status: toCounts(station.diagStatusSTCount),
      predictive: toCounts(station.diagStatusPDMCount),
    },
  }))
}

async function loadStations(): Promise<void> {
  emit('update:selectedStationId', undefined)
  emit('update:selectedEquipmentName', undefined)
  const sublineNodeId = props.nodeId
  if (sublineNodeId === undefined) {
    rows.value = []
    return
  }
  const result = await callApi(() => getSublineStationDiagStatus(sublineNodeId), {
    loading,
    errorToast: { text: '설비 스테이션 목록을 불러오지 못했습니다.' },
  })
  rows.value = toStationRows(result?.stations ?? [])
}

onMounted(loadStations)
watch(() => props.nodeId, loadStations)

function handleRowClick(row: StationListRow): void {
  const isSame = props.selectedStationId === row.id
  emit('update:selectedStationId', isSame ? undefined : row.stationNodeId)
  emit('update:selectedEquipmentName', isSame ? undefined : row.itemName)
}

async function goToEquipmentDetail(
  row: StationListRow,
  group: CountGroupKey,
  col: CountColumnKey,
): Promise<void> {
  await mapNodeTreeStore.loadMapNodeTree()

  const alarmStatus = ALARM_STATUS_BY_COLUMN[col]

  // 합계·정상 칸은 그룹과 상관없이 해당 호기의 대시보드 설비 페이지로 (도면 클릭과 같은 이동)
  if (!alarmStatus) {
    const stationCode = mapNodeTreeStore.getNodeCodeById(row.stationNodeId)
    if (!stationCode) return
    await router.push({ name: 'dashboard-station', params: { stationCode } })
    return
  }

  // 주의·경고·OFF 칸은 알람이력으로. 노드 + 진단타입 + 알람상태를 조회조건으로 넘긴다.

  // 행에는 호기 id만 있으므로 트리에서 상위 노드 체인(샵~호기)을 찾는다.
  const chain = mapNodeTreeStore.getMapNodeChain(row.stationNodeId)
  const nodeIdByType = (nodeType: string): number | undefined =>
    chain.find((node) => node.nodeType === nodeType)?.id

  const query = buildRouteQuery({
    shop: nodeIdByType('SHOP'),
    mainLine: nodeIdByType('MAINLINE'),
    subLine: nodeIdByType('SUBLINE'),
    station: nodeIdByType('STATION'),
    diagnosisType: toDiagnosisType(group),
    alarmStatus,
  })
  await router.push({ name: 'equipment-alarm-history', query })
}
</script>
