<template>
  <div class="period-alarm-line-chart">
    <PeriodAlarmChartHeader
      title="금일 발생 총 알람건 비교"
      :total-count="totalCount"
      :measured-at="measuredAt"
    />

    <div class="period-alarm-line-chart__body">
      <Chart :option="lineChartOption" />
      <div class="period-alarm-line-chart__legend" aria-label="차트 범례">
        <div
          v-for="item in legendItems"
          :key="item.label"
          class="period-alarm-line-chart__legend-item"
        >
          <span
            class="period-alarm-line-chart__legend-marker"
            :style="{ backgroundColor: item.color }"
            aria-hidden="true"
          />
          <Typography variant="body-xs-m" color="var(--color-neutral-black)" line-height="1">
            {{ item.label }}
          </Typography>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { AlarmHourlyCount } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'
import { Chart, type ChartOption } from '@/components/common/chart'
import PeriodAlarmChartHeader from '@/features/_deprecated/dashboard/overview/PeriodAlarmChartHeader.vue'

const props = defineProps<{
  hourlyCounts: AlarmHourlyCount[]
  totalCount: number
  measuredAt: string
}>()

const legendItems = [
  { label: '전일', color: 'var(--color-primary-100)' },
  { label: '금일', color: 'var(--color-primary-500)' },
]

const hourlyPoints = computed(() =>
  [...props.hourlyCounts]
    .sort((a, b) => (a.hour ?? 0) - (b.hour ?? 0))
    .map((bucket) => ({
      label: `${bucket.hour ?? ''}`,
      todayCount: bucket.todayCount ?? 0,
      yesterdayCount: bucket.yesterdayCount ?? 0,
    })),
)

const yAxisMax = computed(() => {
  const maxCount = Math.max(
    0,
    ...hourlyPoints.value.flatMap((item) => [item.todayCount, item.yesterdayCount]),
  )

  return Math.max(200, Math.ceil(maxCount / 50) * 50)
})

const lineChartOption = computed<ChartOption>(() => ({
  animation: false,
  color: ['#e8effa', '#1c63cd'],
  grid: {
    top: 18,
    right: 8,
    bottom: 18,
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
  yAxis: {
    type: 'value',
    min: 0,
    max: yAxisMax.value,
    interval: 50,
    splitLine: { show: false },
    axisLabel: {
      color: '#555555',
      fontFamily: 'Inter, Pretendard, sans-serif',
      fontSize: 10,
    },
  },
  series: [
    {
      name: '전일',
      type: 'line',
      data: hourlyPoints.value.map((item) => item.yesterdayCount),
      symbol: 'none',
      lineStyle: {
        width: 3,
        color: '#e8effa',
      },
      z: 1,
    },
    {
      name: '금일',
      type: 'line',
      data: hourlyPoints.value.map((item) => item.todayCount),
      symbol: 'none',
      lineStyle: {
        width: 3,
        color: '#1c63cd',
      },
      z: 2,
    },
  ],
}))
</script>

<style scoped lang="scss">
.period-alarm-line-chart {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  padding: 14px 14px 8px;

  &__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    flex: 1 1 auto;
    min-height: 0;
    gap: 12px;
  }

  &__legend {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 10px;
  }

  &__legend-item {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  &__legend-marker {
    width: 10px;
    height: 10px;
    border-radius: 2px;
  }
}
</style>
