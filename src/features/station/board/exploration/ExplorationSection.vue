<template>
  <BoardLayout>
    <ChartBoardPanel
      v-for="board in boards"
      :key="board.name"
      :title="board.title"
      :option="createChartOption(board.name)"
    />
  </BoardLayout>
</template>

<script setup lang="ts">
import type { ChartOption } from '@/components/common/chart'

import BoardLayout from '../BoardLayout.vue'
import ChartBoardPanel from './ChartBoardPanel.vue'

type ChartBoardName = 'chart' | 'heatmap' | 'spectrum'

interface ChartBoard {
  title: string
  name: ChartBoardName
}

const boards: ChartBoard[] = [
  { title: '차트', name: 'chart' },
  { title: 'Heatmap', name: 'heatmap' },
  { title: 'Spectrum', name: 'spectrum' },
]

const trendLabels = ['Nov 1', 'Nov 2', 'Nov 3', 'Nov 4', 'Nov 5', 'Nov 6', 'Nov 7']
const heatmapRows = ['Nov 1.1', 'Nov 1.2', 'Nov 1.3', 'Nov 2', 'Nov 3', 'Nov 4', 'Nov 5']
const heatmapColumns = Array.from({ length: 36 }, (_, index) => `${index * 100}`)
const spectrumLabels = Array.from({ length: 42 }, (_, index) => `${index + 1}`)

const heatmapData = heatmapRows.flatMap((_, rowIndex) =>
  heatmapColumns.map((__, columnIndex) => [
    columnIndex,
    rowIndex,
    Number(((rowIndex + 1) * ((columnIndex % 9) + 1) * 0.009).toFixed(3)),
  ]),
)

function createChartOption(name: ChartBoardName): ChartOption {
  if (name === 'chart') {
    return {
      tooltip: { trigger: 'axis' },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: '#777777', fontSize: 10 },
      },
      grid: { top: 28, right: 36, bottom: 32, left: 40 },
      xAxis: {
        type: 'category',
        data: trendLabels,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: '#dfdfdf' } },
        axisLabel: { color: '#777777', fontSize: 10, rotate: -12 },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 60,
        axisLabel: { color: '#949494', fontSize: 10 },
        splitLine: { lineStyle: { color: '#efefef' } },
      },
      series: [
        {
          name: 'ACC',
          type: 'line',
          data: [12, 14, 16, 15, 41, 19, 18],
          symbolSize: 4,
          lineStyle: { color: '#4982d7', width: 2 },
          itemStyle: { color: '#4982d7' },
          areaStyle: { color: 'rgba(73, 130, 215, 0.14)' },
        },
        {
          name: 'Limit',
          type: 'line',
          data: [38, 38, 38, 38, 38, 38, 38],
          symbol: 'none',
          lineStyle: { color: '#e35e58', width: 1 },
        },
      ],
    }
  }

  if (name === 'heatmap') {
    return {
      tooltip: { position: 'top' },
      grid: { top: 8, right: 76, bottom: 28, left: 52 },
      xAxis: {
        type: 'category',
        data: heatmapColumns,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: '#dfdfdf' } },
        axisLabel: { color: '#777777', fontSize: 10, interval: 5 },
      },
      yAxis: {
        type: 'category',
        data: heatmapRows,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: '#dfdfdf' } },
        axisLabel: { color: '#777777', fontSize: 10 },
      },
      visualMap: {
        min: 0,
        max: 0.07,
        right: 8,
        top: 24,
        itemWidth: 24,
        itemHeight: 76,
        calculable: false,
        textStyle: { color: '#777777', fontSize: 10 },
        inRange: { color: ['#0717bd', '#174dce', '#f7d06b', '#dc362e'] },
      },
      series: [
        {
          type: 'heatmap',
          data: heatmapData,
          emphasis: {
            itemStyle: {
              borderColor: '#ffffff',
              borderWidth: 1,
            },
          },
        },
      ],
    }
  }

  return {
    tooltip: { trigger: 'axis' },
    grid: { top: 8, right: 20, bottom: 28, left: 42 },
    xAxis: {
      type: 'category',
      data: spectrumLabels,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfdfdf' } },
      axisLabel: { color: '#949494', fontSize: 9, interval: 5 },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#949494', fontSize: 9 },
      splitLine: { lineStyle: { color: '#efefef' } },
    },
    series: [
      {
        type: 'bar',
        data: spectrumLabels.map((_, index) =>
          Math.round(8 + Math.abs(Math.sin(index * 0.7)) * 34 + (index % 11 === 0 ? 28 : 0)),
        ),
        barWidth: 5,
        itemStyle: { color: '#4982d7' },
      },
    ],
  }
}
</script>
