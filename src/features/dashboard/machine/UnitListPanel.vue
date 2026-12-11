<template>
  <DiagnosisStatusTable
    :title="t('MACHINE_UNIT_LIST', '유닛 목록')"
    :category-label="t('STATION_UNIT_CATEGORY', '유닛구분')"
    :item-label="t('MACHINE_UNIT_NAME', '유닛명')"
    resizable-item
    :rows="rows"
    :loading="loading"
    :error="error"
    :selected-row-ids="selectedUnitId === undefined ? [] : [selectedUnitId]"
    row-clickable
    count-clickable
    @select="handleRowClick"
    @count-click="goToDetail"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import type { DiagStatusCountResult, StationUnitsResult } from '@/apis/dashboard/dashboardApi'
import { VIBRATION_DIAG_TYPE } from '@/constants/diagType'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { buildRouteQuery } from '@/utils/routeQuery'

import DiagnosisStatusTable, {
  type CountColumnKey,
  type CountGroupKey,
  type DiagnosisStatusRow,
  type StatusCounts,
} from '../components/DiagnosisStatusTable.vue'

const PREDICTIVE_DIAG_TYPES = [VIBRATION_DIAG_TYPE, 'ECM', 'PLCB']

// 호기 유닛 데이터는 페이지가 한 번 조회해 알람 목록과 같이 쓴다(자동 새로고침도 페이지에서).
const props = defineProps<{
  data?: StationUnitsResult
  loading?: boolean
  error?: boolean
  selectedUnitId?: number
}>()
const emit = defineEmits<{
  'update:selectedUnitId': [id: number | undefined]
  'update:selectedUnitName': [name: string | undefined]
}>()

function handleRowClick(row: DiagnosisStatusRow): void {
  const isSame = props.selectedUnitId === row.id
  emit('update:selectedUnitId', isSame ? undefined : row.id)
  emit('update:selectedUnitName', isSame ? undefined : row.itemName)
}
const { t } = useI18n()
const router = useRouter()

// 칸 → 조회 화면의 알람레벨 값(공통코드 HEALTH_STATUS). 합계는 조건 없이 전체
const ALARM_LEVEL_BY_COLUMN: Partial<Record<CountColumnKey, string>> = {
  nor: 'normal',
  warn: 'warning',
  alert: 'alert',
  off: 'offline',
}

async function goToDetail(
  row: DiagnosisStatusRow,
  group: CountGroupKey,
  column: CountColumnKey,
): Promise<void> {
  const scope = props.data
  if (!scope) return
  const equipments = scope.units?.find((unit) => unit.unitNodeId === row.id)?.equipments ?? []
  // 유닛의 설비 전체 id. 조회 화면들이 유닛 조건을 쓰지 않으므로 설비로 범위를 넘긴다.
  const unitEquipmentIds = [
    ...new Set(equipments.flatMap((e) => (e.equipmentId !== undefined ? [e.equipmentId] : []))),
  ]

  const isStatus = group === 'status'
  await router.push({
    // 그룹이 화면을 정한다: 상태 → 상태 데이터 조회, 예지보전 → 설비(예지보전) 데이터 조회
    name: isStatus ? 'equipment-status-data' : 'equipment-data',
    query: buildRouteQuery({
      shop: scope.shopNodeId,
      mainLine: scope.mainLineNodeId,
      subLine: scope.sublineNodeId,
      station: scope.stationNodeId,
      // 상태 데이터 화면은 설비 도면이라 설비가 하나일 때만 선택, 예지보전은 유닛 설비 전체
      equipmentId: isStatus
        ? unitEquipmentIds.length === 1
          ? unitEquipmentIds[0]
          : undefined
        : unitEquipmentIds.join(',') || undefined,
      // 상태 데이터 화면은 진단타입이 STP로 고정(페이지 defaults)이라 예지보전만 넘긴다.
      diagnosisType: isStatus ? undefined : PREDICTIVE_DIAG_TYPES.join(','),
      alarmLevel: ALARM_LEVEL_BY_COLUMN[column], // 누른 칸 = 조회 화면의 알람레벨
    }),
  })
}

function toCounts(count?: DiagStatusCountResult): StatusCounts {
  return {
    sum: count?.totalCount ?? 0,
    nor: count?.normalCount ?? 0,
    warn: count?.warningCount ?? 0,
    alert: count?.alertCount ?? 0,
    off: count?.offlineCount ?? 0,
  }
}

const rows = computed<DiagnosisStatusRow[]>(() =>
  (props.data?.units ?? []).map((unit, index) => ({
    id: unit.unitNodeId ?? 0,
    no: index + 1,
    status: normalizeHealthStatus(unit.unitStatus),
    category: unit.unitName,
    itemName: (unit.equipments ?? [])
      .map((equipment) => equipment.equipmentName ?? '')
      .filter(Boolean)
      .join(', '),
    counts: {
      status: toCounts(unit.diagStatusSTCount),
      predictive: toCounts(unit.diagStatusPDMCount),
    },
  })),
)
</script>
