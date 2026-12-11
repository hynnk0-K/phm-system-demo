<template>
  <aside class="alarm-dock-panel" aria-label="PMI 알람 목록">
    <header class="alarm-dock-panel__header">
      <Typography variant="label-lg-sb" color="var(--color-neutral-black)" line-height="1">
        알람 목록
      </Typography>
    </header>

    <AppDivider />

    <AlarmDockFilter
      v-model:selected-main-line="selectedMainLine"
      v-model:selected-sub-line="selectedSubLine"
      v-model:active-sort-tab="activeSortTab"
      v-model:sort-direction="sortDirection"
      :main-line-options="mainLineOptions"
      :sub-line-options="subLineOptions"
      :sort-tabs="SORT_TABS"
    />

    <section class="alarm-dock-panel__list" aria-label="PMI 알람 카드 목록">
      <AlarmCard
        v-for="alarm in alarmRows"
        :key="alarm.id"
        :alarm="alarm"
        @confirm-station="refreshPmiAlarms"
        @confirm-alarm="refreshPmiAlarms"
        @navigate="emit('close')"
      />
    </section>
  </aside>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { computed, ref, watch } from 'vue'

import {
  getPmiAlarms,
  type PmiAlarmResponse,
  type PmiSensorResponse,
  type PmiStationResponse,
} from '@/apis/alarms/alarmsApi'
import { AppDivider, Typography } from '@/components/app'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { useMapNodeTreeOptions } from '@/composables/useMapNodeTreeOptions'
import { type HealthStatus, normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'
import { toFilterId } from '@/utils/convert'

import AlarmCard from './components/AlarmCard.vue'
import AlarmDockFilter from './components/AlarmDockFilter.vue'
import type {
  AlarmSortDirection,
  AlarmSortTab,
  PmiAlarm,
  PmiAlarmEquipment,
  PmiAlarmLevel,
  PmiAlarmRow,
} from './types'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

// 공장별로 빌드 시 .env 로 주입. MAINLINE 이면 shop=mainLine / process=subLine 으로 매핑한다.
const NODE_TYPE = import.meta.env.VITE_GROUP_NODE_TYPE ?? 'SHOP'

const SORT_TABS: { label: string; value: AlarmSortTab }[] = [
  { label: '건수', value: 'count' },
  { label: '기간', value: 'period' },
]
const LEVEL_PRIORITY: Record<HealthStatus, number> = {
  offline: 0,
  init: 0,
  normal: 0,
  warning: 1,
  alert: 2,
}

const { getLabel: getHealthStatusLabel } = useCodeOptions('HEALTH_STATUS')
const { localizedName } = useLocalizedName()
// 메인라인/서브라인 옵션은 맵 노드 트리에서 node id 기준으로 가져와 cascade한다.
const { nodeOptions } = useMapNodeTreeOptions({ hasEquipment: true })
const mainLineOptions = computed(() => nodeOptions('MAINLINE'))

const stations = ref<PmiStationResponse[]>([])
const selectedMainLine = ref<string>()
const selectedSubLine = ref<string>()
const activeSortTab = ref<AlarmSortTab>('count')
const sortDirection = ref<AlarmSortDirection>('asc')

// 선택한 메인라인(node id) 하위 서브라인만 노출(cascade). 미선택이면 전체 서브라인.
const subLineOptions = computed(() =>
  nodeOptions('SUBLINE', toFilterId(selectedMainLine.value ?? '')),
)

// 메인라인이 바뀌면 하위 서브라인 선택은 더 이상 유효하지 않으므로 초기화한다.
watch(selectedMainLine, () => {
  selectedSubLine.value = undefined
})

async function refreshPmiAlarms(): Promise<void> {
  const result = await callApi(() => getPmiAlarms())
  stations.value = result ?? []
}

watch(
  () => props.open,
  (open) => {
    if (open) refreshPmiAlarms()
  },
)

interface ResolvedGroup {
  shopName: string
  shopValue: string
  processName: string
  processValue: string
}

// 옵션 value 는 코드가 비어있을 수 있으므로 nodeId 기준으로 만든다.
function resolveGroupNames(station: PmiStationResponse): ResolvedGroup {
  const toValue = (id: number | undefined): string => (id != null ? String(id) : '')

  if (NODE_TYPE === 'MAINLINE') {
    return {
      shopName: station.mainLineName ?? '',
      shopValue: toValue(station.mainLineNodeId),
      processName: station.subLineName ?? '',
      processValue: toValue(station.subLineNodeId),
    }
  }
  return {
    shopName: station.shopName ?? '',
    shopValue: toValue(station.shopNodeId),
    processName: station.mainLineName ?? '',
    processValue: toValue(station.mainLineNodeId),
  }
}

function worstAlarmLevel(levels: (string | undefined)[]): HealthStatus {
  return levels.reduce<HealthStatus>((worst, raw) => {
    const level = normalizeHealthStatus(raw)
    return LEVEL_PRIORITY[level] > LEVEL_PRIORITY[worst] ? level : worst
  }, 'normal')
}

function formatElapsedText(issuedAt?: string): string {
  if (!issuedAt) return ''
  const past = dayjs(issuedAt)
  if (!past.isValid()) return ''
  const now = dayjs()
  const days = now.diff(past, 'day')
  const hours = now.diff(past, 'hour') % 24
  const minutes = now.diff(past, 'minute') % 60
  return `${days}일 ${hours}시간 ${minutes}분 경과`
}

function toMillis(value?: string): number {
  return value ? dayjs(value).valueOf() : 0
}

function mapAlarmRow(sensor: PmiSensorResponse, alarm: PmiAlarmResponse): PmiAlarmRow {
  const status = normalizeHealthStatus(alarm.alarmLevel)
  return {
    id: alarm.alarmId ?? 0,
    // 센서명은 언어 설정에 맞는 이름(nameKo/nameEn)으로 보여주고, 이름이 없으면 태그명을 쓴다.
    name: localizedName(sensor) || (sensor.tagName ?? ''),
    diagnosisType: alarm.diagTypeCode ?? '',
    status,
    statusLabel: getHealthStatusLabel(status),
  }
}

function mapStation(station: PmiStationResponse): PmiAlarm {
  const stationId = station.stationNodeId ?? 0

  // 설비별로 알람 행을 그룹핑하고, 동시에 worst level 도 함께 계산한다 (1행 = 1알람).
  const equipments: PmiAlarmEquipment[] = []
  const alarmLevels: (string | undefined)[] = []
  for (const equipment of station.equipments ?? []) {
    const alarms: PmiAlarmRow[] = []
    for (const sensor of equipment.sensors ?? []) {
      for (const alarm of sensor.alarms ?? []) {
        alarms.push(mapAlarmRow(sensor, alarm))
        alarmLevels.push(alarm.alarmLevel)
      }
    }
    equipments.push({
      id: equipment.equipmentId ?? 0,
      name: localizedName(equipment) || (equipment.equipmentCode ?? ''),
      alarms,
    })
  }

  const worst = worstAlarmLevel(alarmLevels)
  const level: PmiAlarmLevel = worst === 'alert' ? 'alert' : 'warning'
  const group = resolveGroupNames(station)

  return {
    id: stationId,
    level,
    levelLabel: getHealthStatusLabel(level),
    shopName: group.shopName,
    processName: group.processName,
    stationName: station.stationName ?? '',
    shopNodeId: station.shopNodeId,
    mainLineNodeId: station.mainLineNodeId,
    subLineNodeId: station.subLineNodeId,
    oldestIssuedAt: station.oldestIssuedAt,
    elapsedText: formatElapsedText(station.oldestIssuedAt),
    repeatCount: station.annualConfirmCount ?? 0,
    equipments,
  }
}

const alarmRows = computed<PmiAlarm[]>(() => {
  const filtered = stations.value.filter((station) => {
    // 선택한 메인라인/서브라인(node id)을 station의 nodeId와 매칭
    if (selectedMainLine.value && String(station.mainLineNodeId) !== selectedMainLine.value)
      return false
    if (selectedSubLine.value && String(station.subLineNodeId) !== selectedSubLine.value)
      return false
    return true
  })

  const direction = sortDirection.value === 'asc' ? 1 : -1
  const sorted = [...filtered].sort((left, right) => {
    if (activeSortTab.value === 'count') {
      return ((left.annualConfirmCount ?? 0) - (right.annualConfirmCount ?? 0)) * direction
    }
    return (toMillis(left.oldestIssuedAt) - toMillis(right.oldestIssuedAt)) * direction
  })

  return sorted.map(mapStation)
})
</script>

<style scoped lang="scss">
.alarm-dock-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 13.5px 8px;
  }

  &__list {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    overflow: auto;
  }
}
</style>
