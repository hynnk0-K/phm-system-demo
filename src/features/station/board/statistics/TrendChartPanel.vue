<template>
  <div class="trend-chart-panel">
    <Chart :option="chartOption" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { ChartOption } from '@/components/common/chart'
import { Chart } from '@/components/common/chart'

const CHART_X_LABELS = [
  '2021-04-21',
  '2021-12-06',
  '2022-07-23',
  '2023-03-09',
  '2023-10-24',
  '2024-06-09',
  '2025-01-24',
  '2025-09-10',
]

const chartSeriesData = Array.from({ length: 240 }, (_, index) =>
  Number((65 + Math.sin(index * 0.45) * 12 + Math.sin(index * 0.07) * 3).toFixed(2)),
)

const chartXAxisLabels = (() => {
  const interval = Math.floor(chartSeriesData.length / CHART_X_LABELS.length)
  return chartSeriesData.map((_, index) => {
    if (index % interval !== 0) return ''
    const tickIndex = Math.min(Math.floor(index / interval), CHART_X_LABELS.length - 1)
    return CHART_X_LABELS[tickIndex]
  })
})()

const SERIES_COLORS = {
  diff: '#1c63cd',
  current: '#023e7c',
  past: '#f6b11b',
}

const chartOption = computed<ChartOption>(() => ({
  tooltip: { trigger: 'axis' },
  legend: {
    bottom: 0,
    icon: 'roundRect',
    itemWidth: 24,
    itemHeight: 12,
    itemGap: 24,
    textStyle: { color: '#555555', fontSize: 12 },
  },
  grid: { top: 16, right: 12, bottom: 48, left: 32 },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: chartXAxisLabels,
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#dfdfdf' } },
    axisLabel: { color: '#909399', fontSize: 9 },
  },
  yAxis: {
    type: 'value',
    min: 45,
    max: 105,
    interval: 15,
    axisLabel: { color: '#909399', fontSize: 9 },
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: '#efefef' } },
  },
  series: [
    {
      name: '차이',
      type: 'line',
      data: chartSeriesData,
      symbol: 'none',
      smooth: 0.2,
      lineStyle: { color: SERIES_COLORS.diff, width: 1 },
      itemStyle: { color: SERIES_COLORS.diff },
    },
    {
      name: '현재',
      type: 'line',
      data: chartSeriesData.map(() => 69.19),
      symbol: 'none',
      lineStyle: { color: SERIES_COLORS.current, width: 1.5, type: 'dashed' },
      itemStyle: { color: SERIES_COLORS.current },
    },
    {
      name: '과거',
      type: 'line',
      data: chartSeriesData.map(() => 63.07),
      symbol: 'none',
      lineStyle: { color: SERIES_COLORS.past, width: 1.5, type: 'dashed' },
      itemStyle: { color: SERIES_COLORS.past },
    },
  ],
}))
</script>

<style scoped lang="scss">
.trend-chart-panel {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 280px;
  min-width: 0;
}
</style>
