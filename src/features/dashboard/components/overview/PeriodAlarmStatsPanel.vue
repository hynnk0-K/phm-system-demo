<template>
  <SectionPanel class="period-alarm-stats-panel">
    <template #header>
      <div class="period-alarm-stats-panel__header">
        <div class="period-alarm-stats-panel__tab-area">
          <div class="period-alarm-stats-panel__title">
            <Typography variant="label-md-m" color="var(--color-neutral-gray-700)">{{
              activeAlarmTabLabel
            }}</Typography>
          </div>
          <ScrollStrip v-if="showTabs" class="period-alarm-stats-panel__tabs">
            <AppTabs
              v-model="activeAlarmTab"
              class="period-alarm-stats-panel__app-tabs"
              :items="alarmTabItems"
            />
          </ScrollStrip>
          <div v-else class="period-alarm-stats-panel__single-title">
            <Typography variant="label-md-m" color="var(--color-neutral-gray-700)">
              금일 발생 총 알람건 비교
            </Typography>
          </div>
        </div>

        <PeriodAlarmStatsViewSwitch v-model="activeViewMode" />
      </div>
    </template>

    <div class="period-alarm-stats-panel__content">
      <PeriodAlarmStatsSummary :items="alarmSummaryItems" />
      <!-- 단일타이틀 모드(메인라인)는 패널 헤더에 제목이 이미 있어 차트 헤더 제목은 숨긴다 -->
      <PeriodAlarmLineChart
        v-if="activeViewMode === 'line'"
        :hourly-counts="alarmDailySummary?.hourlyCounts ?? []"
        :measured-at="measuredAt"
        :show-title="showTabs"
      />
      <PeriodAlarmBarChart v-else :items="alarmChartItems" :show-title="showTabs" />
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  type AlarmDailySummaryResult,
  type DashboardOverviewResponse,
  getAlarmDailySummary,
  type GroupNodeType,
} from '@/apis/dashboard/dashboardApi'
import { AppTabs, ScrollStrip, Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import PeriodAlarmBarChart from '@/features/dashboard/components/overview/PeriodAlarmBarChart.vue'
import PeriodAlarmLineChart from '@/features/dashboard/components/overview/PeriodAlarmLineChart.vue'
import PeriodAlarmStatsSummary from '@/features/dashboard/components/overview/PeriodAlarmStatsSummary.vue'
import PeriodAlarmStatsViewSwitch from '@/features/dashboard/components/overview/PeriodAlarmStatsViewSwitch.vue'
import type {
  AlarmStatsViewMode,
  AlarmSummaryItem,
} from '@/features/dashboard/components/overview/types'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds } from '@/utils/date'

const props = withDefaults(
  defineProps<{
    groupNodeItems?: DashboardOverviewResponse[]
    selectedNodeId?: number
    showTabs?: boolean
    // 왼쪽 제목을 직접 지정할 때 (예: 서브라인 화면은 서브라인 이름)
    title?: string
    // 알람 요약 조회 단위 (메인라인 화면 MAINLINE, 서브라인 화면 SUBLINE). 미지정 시 빌드 환경값
    groupNodeType?: GroupNodeType
  }>(),
  {
    groupNodeItems: () => [],
    selectedNodeId: undefined,
    showTabs: true,
    title: undefined,
    groupNodeType: undefined,
  },
)

const activeAlarmTab = ref('all')
const activeViewMode = ref<AlarmStatsViewMode>('line')
const alarmDailySummary = ref<AlarmDailySummaryResult>()
const measuredAt = ref('')

// 외부에서 selectedNodeId 가 지정되면 해당 그룹 노드 탭을 선택
watch(
  [() => props.groupNodeItems, () => props.selectedNodeId],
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

// 왼쪽 제목: 지정한 제목이 있으면 그것, 없으면 지금 선택된 탭 이름 (전체 / 각 메인라인)
const activeAlarmTabLabel = computed(
  () =>
    props.title ||
    (alarmTabItems.value.find((tab) => tab.name === activeAlarmTab.value)?.label ?? '전체'),
)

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

// 탭이 없는 화면(메인라인·서브라인)은 화면의 노드 하나만 보므로 selectedNodeId를 그대로 쓴다.
// 탭이 있는 종합현황은 선택한 탭의 노드(전체 탭이면 없음)를 쓴다.
const summaryNodeId = computed(() =>
  props.showTabs ? selectedGroupNodeItem.value?.nodeId : props.selectedNodeId,
)

async function fetchAlarmDailySummary(): Promise<void> {
  const nodeId = summaryNodeId.value
  // 메인라인·서브라인 화면은 노드 id가 정해지기 전에 조회하면 전체 값이 와 버리므로 기다린다.
  if (!props.showTabs && nodeId === undefined) return

  const result = await callApi(
    () => getAlarmDailySummary({ nodeType: props.groupNodeType, nodeId }),
    {
      errorToast: { text: '알람 요약을 불러오지 못했습니다.' },
    },
  )
  if (!result || summaryNodeId.value !== nodeId) return

  alarmDailySummary.value = result
  measuredAt.value = formatDateTimeWithSeconds(new Date().toISOString())
}

// 종합현황은 탭이 바뀔 때, 메인라인·서브라인은 화면의 노드가 정해지거나 바뀔 때 조회한다.
watch(summaryNodeId, fetchAlarmDailySummary, { immediate: true })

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
    align-self: stretch;
    justify-content: space-between;
    gap: 16px;
    height: 100%;
    width: 100%;
    min-width: 0;
  }

  &__tab-area {
    display: flex;
    align-items: center;
    align-self: stretch;
    flex: 1 1 auto;
    min-width: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    align-self: stretch;
    flex: 0 0 224px;
    width: 224px;
    border-right: 1px solid var(--color-neutral-gray-300);
  }

  &__tabs {
    flex: 1 1 auto;
    min-width: 0;
    padding-left: 16px;
  }

  &__single-title {
    display: flex;
    align-items: center;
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
