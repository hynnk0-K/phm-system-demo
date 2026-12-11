<template>
  <SectionPanel class="period-alarm-stats-panel">
    <template #header>
      <div class="period-alarm-stats-panel__header">
        <div class="period-alarm-stats-panel__tab-area">
          <div class="period-alarm-stats-panel__title">
            <Typography variant="label-md-m" color="var(--color-neutral-gray-700)">전체</Typography>
          </div>
          <ScrollStrip class="period-alarm-stats-panel__tabs">
            <AppTabs
              v-model="activeAlarmTab"
              class="period-alarm-stats-panel__app-tabs"
              :items="alarmTabItems"
            />
          </ScrollStrip>
        </div>

        <PeriodAlarmStatsViewSwitch v-model="activeViewMode" />
      </div>
    </template>

    <div class="period-alarm-stats-panel__content">
      <PeriodAlarmStatsSummary :items="alarmSummaryItems" />
      <PeriodAlarmLineChart
        v-if="activeViewMode === 'line'"
        :hourly-counts="alarmDailySummary?.hourlyCounts ?? []"
        :total-count="alarmDailySummary?.todayTotalCount ?? 0"
        :measured-at="measuredAt"
      />
      <PeriodAlarmBarChart v-else :items="alarmChartItems" />
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import {
  type AlarmDailySummaryResult,
  type DashboardOverviewResponse,
  getAlarmDailySummary,
} from '@/apis/dashboard/dashboardApi'
import { AppTabs, ScrollStrip, Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import PeriodAlarmBarChart from '@/features/_deprecated/dashboard/overview/PeriodAlarmBarChart.vue'
import PeriodAlarmLineChart from '@/features/_deprecated/dashboard/overview/PeriodAlarmLineChart.vue'
import PeriodAlarmStatsSummary from '@/features/_deprecated/dashboard/overview/PeriodAlarmStatsSummary.vue'
import PeriodAlarmStatsViewSwitch from '@/features/_deprecated/dashboard/overview/PeriodAlarmStatsViewSwitch.vue'
import type {
  AlarmStatsViewMode,
  AlarmSummaryItem,
} from '@/features/_deprecated/dashboard/overview/types'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds } from '@/utils/date'

const props = withDefaults(
  defineProps<{
    groupNodeItems?: DashboardOverviewResponse[]
    activeNodeId?: number
  }>(),
  {
    groupNodeItems: () => [],
    activeNodeId: undefined,
  },
)

const activeAlarmTab = ref('all')
const activeViewMode = ref<AlarmStatsViewMode>('line')
const alarmDailySummary = ref<AlarmDailySummaryResult>()
const measuredAt = ref('')

// 외부에서 activeNodeId 가 지정되면 해당 그룹 노드 탭을 선택
watch(
  [() => props.groupNodeItems, () => props.activeNodeId],
  ([items, nodeId]) => {
    if (nodeId === undefined) {
      activeAlarmTab.value = 'all'
      return
    }
    const idx = items.findIndex((item) => item.nodeId === nodeId)
    if (idx >= 0) {
      activeAlarmTab.value = getGroupNodeTabName(items[idx], idx)
    }
  },
  { immediate: true },
)

const alarmTabItems = computed(() => [
  { label: '전체', name: 'all' },
  ...props.groupNodeItems.map((item, index) => ({
    label: item.nodeName ?? item.nodeCode ?? `그룹 ${index + 1}`,
    name: getGroupNodeTabName(item, index),
  })),
])

const selectedGroupNodeItem = computed(() =>
  props.groupNodeItems.find(
    (item, index) => getGroupNodeTabName(item, index) === activeAlarmTab.value,
  ),
)

const alarmSummaryItems = computed<AlarmSummaryItem[]>(() => [
  { label: '금일 발생 총 알람건수', value: alarmDailySummary.value?.todayTotalCount ?? 0 },
  { label: '전일 대비 알람 건수', value: alarmDailySummary.value?.deltaFromYesterday ?? 0 },
  { label: '재발 알람 건수', value: alarmDailySummary.value?.todayRecurringCount ?? 0 },
])

const alarmChartItems = computed(() => alarmDailySummary.value?.byDiagType ?? [])

function getGroupNodeTabName(item: DashboardOverviewResponse, index: number): string {
  return item.nodeId !== undefined ? `node-${item.nodeId}` : `node-${item.nodeCode ?? index}`
}

async function fetchAlarmDailySummary(): Promise<void> {
  const result = await callApi(
    () => getAlarmDailySummary({ nodeId: selectedGroupNodeItem.value?.nodeId }),
    {
      errorToast: { text: '알람 요약을 불러오지 못했습니다.' },
    },
  )
  if (!result) return

  alarmDailySummary.value = result
  measuredAt.value = formatDateTimeWithSeconds(new Date().toISOString())
}

onMounted(async () => {
  await fetchAlarmDailySummary()
})

watch(activeAlarmTab, async () => {
  await fetchAlarmDailySummary()
})

useAutoRefresh(fetchAlarmDailySummary)
</script>

<style scoped lang="scss">
.period-alarm-stats-panel {
  flex: 1 1 0;
  min-width: 0;
  height: 170px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
    min-width: 0;
  }

  &__tab-area {
    display: flex;
    align-items: center;
    flex: 1 1 auto;
    min-width: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    flex: 0 0 224px;
    width: 224px;
    border-right: 1px solid var(--color-neutral-gray-300);
  }

  &__tabs {
    flex: 1 1 auto;
    min-width: 0;
    padding-left: 16px;
  }

  &__app-tabs {
    padding-top: 12px;
  }

  &__content {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    align-items: stretch;
    flex: 1 1 auto;
    min-height: 0;
  }
}
</style>
