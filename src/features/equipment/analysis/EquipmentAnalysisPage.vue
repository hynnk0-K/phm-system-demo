<template>
  <div class="data-analysis-page">
    <PageHeaderContent>
      <EquipmentAnalysisFilter
        :filters="filters"
        :equipments="equipments"
        @update-filter="updateFilter"
        @reset="handleReset"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="data-analysis-page__content" padding="16px">
      <AppSkeleton v-if="chartsLoading" variant="image" />

      <ChartPanel
        v-for="chart in charts"
        v-else-if="charts.length > 0"
        :key="chart.chartId"
        :chart="chart"
        :charts="charts"
        :show-equipment="showEquipment"
        :highlight-sensor-id="originSensorId"
        :load-candles="fetchCandles"
        :load-bars="fetchEquipmentBars"
        @update-bucket="changeBucket"
        @toggle-candle="toggleCandle"
        @merge="setMergedSensors"
      />

      <div v-else class="data-analysis-page__empty">
        <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
          설비와 진단타입을 선택한 뒤 조회해 주세요.
        </Typography>
      </div>
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { AppSkeleton, Typography } from '@/components/app'
import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { type SearchFilterTrigger, useSearchFilter } from '@/composables/useSearchFilter'
import { toFilterIds, toMultiFilterValue } from '@/utils/convert'
import { recentMinutesRange } from '@/utils/date'
import { toast } from '@/utils/toast'

import ChartPanel from './components/ChartPanel.vue'
import EquipmentAnalysisFilter from './components/EquipmentAnalysisFilter.vue'
import { type AnalysisChartTarget, useAnalysisCharts } from './composables/useAnalysisCharts'
import { useSensorTree } from './composables/useSensorTree'
import { ANALYSIS_FILTER_CASCADE, ANALYSIS_FILTER_FIELDS } from './constants'
import type { AnalysisFilterKey } from './types'

const [periodStart, periodEnd] = recentMinutesRange(30)

// 설비 데이터 조회 등에서 지정해 넘어온 센서. 표에서 강조한다.
// useSearchFilter(consumeQuery)가 쿼리를 지우므로 그 전에 읽어둔다.
const route = useRoute()
const originSensorId =
  typeof route.query.sensorIds === 'string' ? toFilterIds(route.query.sensorIds)[0] : undefined

const {
  charts,
  loading: chartsLoading,
  load,
  changeBucket,
  toggleCandle,
  setMergedSensors,
  fetchCandles,
  fetchEquipmentBars,
  clear,
} = useAnalysisCharts()

// 다른 화면에서 쿼리로 넘어오면 조회가 진단타입 트리 로딩보다 먼저 실행된다.
// 그때는 바로 경고하지 않고, 트리가 준비된 뒤 이어서 조회한다.
const searchPending = ref(false)

const { filters, handleSearch, handleReset, updateFilter } = useSearchFilter<AnalysisFilterKey>({
  fields: ANALYSIS_FILTER_FIELDS,
  cascade: ANALYSIS_FILTER_CASCADE,
  defaults: { periodStart, periodEnd },
  consumeQuery: true,
  onSearch: runSearch,
})

// 진단타입 트리는 조회 버튼과 무관하게, 설비를 고르는 즉시 받아온다.
const { equipments } = useSensorTree({
  equipmentIds: () => toFilterIds(filters.equipmentId),
})

// 설비로 구분할지는 필터가 아니라 "조회된 결과"를 기준으로 판단한다.
// 필터의 설비 선택을 보면, 조회하지 않았는데도 이미 그려진 카드의 제목·표가 따라 바뀐다.
const showEquipment = computed(
  () =>
    new Set(charts.value.flatMap((chart) => chart.series.map((item) => item.equipmentName))).size >
    1,
)

// 차트 제목에 쓸 설비명/진단타입명은 응답이 아니라 트리에서 가져온다.
function selectedTargets(): AnalysisChartTarget[] {
  const selectedIds = toFilterIds(filters.sensorIds)

  return equipments.value.flatMap((equipment) =>
    equipment.sensors
      .filter((sensor) => selectedIds.includes(sensor.sensorId))
      .map((sensor) => ({
        sensorId: sensor.sensorId,
        sensorName: sensor.sensorName,
        diagTypeCode: sensor.diagTypeCode,
        diagTypeName: sensor.diagTypeName,
        nodeType: sensor.nodeType,
        equipmentName: equipment.equipmentName,
      })),
  )
}

function runSearch(trigger: SearchFilterTrigger = 'search'): void {
  // 초기화는 조건을 비우는 동작이라 안내 없이 결과만 지운다.
  if (trigger === 'reset') {
    searchPending.value = false
    clear()
    return
  }

  if (!filters.periodStart || !filters.periodEnd) {
    toast.warning('기간을 선택해 주세요.')
    return
  }

  const targets = selectedTargets()
  if (targets.length === 0) {
    // 고른 센서는 있는데 트리가 아직 없으면 트리 로딩을 기다렸다가 이어서 조회한다.
    if (toFilterIds(filters.sensorIds).length > 0) {
      searchPending.value = true
      return
    }

    toast.warning('진단타입을 선택해 주세요.')
    return
  }

  searchPending.value = false
  load({
    targets,
    periodStart: filters.periodStart,
    periodEnd: filters.periodEnd,
    // 기간비교가 켜져 있을 때만 B 구간을 넘긴다. (넘기면 조회가 compare 로 분기한다)
    comparePeriodStart: filters.periodCompare === 'true' ? filters.comparePeriodStart : '',
    comparePeriodEnd: filters.periodCompare === 'true' ? filters.comparePeriodEnd : '',
  })
}

// 설비 선택이 바뀌어도 남아있는 설비의 진단타입 선택은 유지
watch(equipments, () => {
  const availableSensorIds = new Set(equipments.value.flatMap((equipment) => equipment.sensorIds))
  const kept = toFilterIds(filters.sensorIds).filter((id) => availableSensorIds.has(id))
  const next = toMultiFilterValue(kept)

  if (next !== filters.sensorIds) filters.sensorIds = next

  // 기간비교는 설비가 하나일 때만 쓸 수 있다. 설비가 늘어나면 자동으로 끈다.
  if (equipments.value.length !== 1) filters.periodCompare = ''

  // 쿼리로 진입해 미뤄둔 조회가 있으면 트리가 준비된 지금 다시 시도한다.
  // (아직도 준비 전이면 runSearch가 다시 미뤄두므로 여기서 따로 판단하지 않는다)
  if (searchPending.value) runSearch()
})
</script>

<style scoped lang="scss">
.data-analysis-page {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__content {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  &__empty {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1 1 auto;
  }
}
</style>
