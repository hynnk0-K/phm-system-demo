<template>
  <div class="period-alarm-line-chart">
    <PeriodAlarmChartHeader
      title="금일 발생 총 알람건 비교"
      :measured-at="measuredAt"
      :show-title="showTitle"
    />

    <div class="period-alarm-line-chart__body">
      <Chart :option="lineChartOption" />
      <div class="period-alarm-line-chart__legend" aria-label="차트 범례">
        <button
          v-for="item in legendItems"
          :key="item.label"
          type="button"
          class="period-alarm-line-chart__legend-item"
          :class="{
            'period-alarm-line-chart__legend-item--dimmed':
              selectedLabel !== undefined && selectedLabel !== item.label,
          }"
          :aria-pressed="selectedLabel === item.label"
          @click="toggleLegend(item.label)"
        >
          <span
            class="period-alarm-line-chart__legend-marker"
            :style="{ backgroundColor: item.color }"
            aria-hidden="true"
          />
          <Typography variant="body-xs-m" color="var(--color-neutral-black)" line-height="1">
            {{ item.label }}
          </Typography>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { AlarmHourlyCount } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'
import { Chart, type ChartOption } from '@/components/common/chart'
import {
  ALARM_CHART_GRID_BOTTOM,
  ALARM_CHART_GRID_TOP,
  createAlarmCountYAxis,
} from '@/features/dashboard/components/overview/alarmCountAxis'
import PeriodAlarmChartHeader from '@/features/dashboard/components/overview/PeriodAlarmChartHeader.vue'

const props = withDefaults(
  defineProps<{
    hourlyCounts: AlarmHourlyCount[]
    measuredAt: string
    showTitle?: boolean
  }>(),
  {
    showTitle: true,
  },
)

const legendItems = [
  { label: '전일', color: 'var(--color-primary-100)' },
  { label: '금일', color: 'var(--color-primary-500)' },
]

// 범례 클릭 시 그 라인(전일/금일)만 보여준다. 같은 범례를 다시 누르면 둘 다 보인다.
const selectedLabel = ref<string>()

function toggleLegend(label: string): void {
  selectedLabel.value = selectedLabel.value === label ? undefined : label
}

const hourlyPoints = computed(() =>
  [...props.hourlyCounts]
    .sort((a, b) => (a.hour ?? 0) - (b.hour ?? 0))
    .map((bucket) => ({
      label: `${bucket.hour ?? ''}`,
      todayCount: bucket.todayCount ?? 0,
      yesterdayCount: bucket.yesterdayCount ?? 0,
    })),
)

// 라인 위 건수 라벨
const pointValueLabel = {
  show: true,
  position: 'top',
  color: '#555555',
  fontFamily: 'Inter, Pretendard, sans-serif',
  fontSize: 10,
  formatter: (params: { value: number }) => (params.value ? String(params.value) : ''),
}

// 값 있는 지점에만 심볼을 둔다. (라인 라벨은 심볼에 붙어 그려지므로 symbol:'none'이면 라벨도 사라짐)
function toLinePoint(value: number) {
  return { value, symbol: value ? 'circle' : 'none' }
}

const lineChartOption = computed<ChartOption>(() => ({
  animation: false,
  color: ['#e8effa', '#1c63cd'],
  grid: {
    top: ALARM_CHART_GRID_TOP,
    right: 8,
    bottom: ALARM_CHART_GRID_BOTTOM,
    left: 32,
    containLabel: false,
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: hourlyPoints.value.map((item) => item.label),
    axisTick: { show: false },
    axisLine: {
      lineStyle: {
        color: '#dfdfdf',
      },
    },
    axisLabel: {
      color: '#555555',
      fontFamily: 'Inter, Pretendard, sans-serif',
      fontSize: 10,
      margin: 6,
    },
  },
  // 막대 차트와 같은 y축 간격을 쓴다. (보이는 라인의 최댓값 기준)
  yAxis: createAlarmCountYAxis(
    Math.max(
      0,
      ...visibleLineSeries.value.flatMap((item) => item.data.map((point) => point.value)),
    ),
  ),
  series: visibleLineSeries.value,
}))

const visibleLineSeries = computed(() =>
  lineSeries.value.filter(
    (item) => selectedLabel.value === undefined || item.name === selectedLabel.value,
  ),
)

// 한 줄만 남아도 색이 바뀌지 않도록 시리즈마다 색을 직접 지정한다. (팔레트 순서에 기대지 않음)
const lineSeries = computed(() => [
  {
    name: '전일',
    type: 'line',
    data: hourlyPoints.value.map((item) => toLinePoint(item.yesterdayCount)),
    symbolSize: 6,
    label: pointValueLabel,
    itemStyle: { color: '#e8effa' },
    lineStyle: {
      width: 3,
      color: '#e8effa',
    },
    z: 1,
  },
  {
    name: '금일',
    type: 'line',
    data: hourlyPoints.value.map((item) => toLinePoint(item.todayCount)),
    symbolSize: 6,
    label: pointValueLabel,
    itemStyle: { color: '#1c63cd' },
    lineStyle: {
      width: 3,
      color: '#1c63cd',
    },
    z: 2,
  },
])
</script>

<style scoped lang="scss">
.period-alarm-line-chart {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  padding: 14px 14px 8px;

  // 차트 위, 범례 아래로 쌓는다. (차트가 남는 높이를 모두 쓴다)
  &__body {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    gap: 4px;
  }

  // 범례는 차트 아래 가운데에 가로로 놓고, 많으면 다음 줄로 넘긴다.
  &__legend {
    display: flex;
    flex: 0 0 auto;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 12px;
  }

  &__legend-item {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;

    // 선택되지 않은 범례는 흐리게 표시
    &--dimmed {
      opacity: 0.35;
    }
  }

  &__legend-marker {
    width: 10px;
    height: 10px;
    border-radius: 2px;
  }
}
</style>
