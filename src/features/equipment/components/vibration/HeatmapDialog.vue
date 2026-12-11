<template>
  <AppModal
    :model-value="modelValue"
    title="Heatmap"
    width="960px"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="heatmap-dialog__chart">
      <AppSkeleton v-if="loading" variant="image" />
      <div v-else-if="isEmpty" class="heatmap-dialog__empty">
        <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
          데이터가 없습니다.
        </Typography>
      </div>
      <Chart v-else :option="chartOption" />
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { SpectrumSeriesResponse } from '@/apis/plcData/vmDataApi'
import { AppModal, AppSkeleton, Typography } from '@/components/app'
import { Chart, type ChartOption } from '@/components/common/chart'
import { formatDateTime } from '@/utils/date'
import { formatDecimal } from '@/utils/number'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    spectrumSeries?: SpectrumSeriesResponse
    loading?: boolean
  }>(),
  { spectrumSeries: undefined, loading: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

// 스펙트럼 포인트가 하나도 없으면 그릴 게 없으므로 빈 상태로 처리한다.
const isEmpty = computed(
  () => !(props.spectrumSeries?.items ?? []).some((item) => (item.points?.length ?? 0) > 0),
)

// 컬러스케일: RdBu 11단계
const HEATMAP_COLORS = [
  '#053061',
  '#2166ac',
  '#4393c3',
  '#92c5de',
  '#d1e5f0',
  '#f7f7f7',
  '#fddbc7',
  '#f4a582',
  '#d6604d',
  '#b2182b',
  '#67001f',
]

const chartOption = computed<ChartOption>(() => {
  const items = props.spectrumSeries?.items ?? []
  const frequencies = (items[0]?.points ?? []).map((point) => point.x ?? 0)
  const dateLabels = items.map((item) => formatDateTime(item.measDate ?? ''))

  // heatmap data: [xIndex, yIndex, value]
  const heatmapData: [number, number, number][] = []
  let minAmp = Infinity
  let maxAmp = -Infinity
  items.forEach((item, yIdx) => {
    ;(item.points ?? []).forEach((point, xIdx) => {
      const amp = point.y ?? 0
      heatmapData.push([xIdx, yIdx, amp])
      if (amp < minAmp) minAmp = amp
      if (amp > maxAmp) maxAmp = amp
    })
  })

  return {
    animation: false,
    grid: { top: 16, right: 80, bottom: 48, left: 16, containLabel: true },
    tooltip: {
      position: 'top',
      formatter: (params: { value: number[] }) => {
        const [xIdx, yIdx, value] = params.value
        return `시간: ${dateLabels[yIdx] ?? ''}<br/>주파수: ${(frequencies[xIdx] ?? 0).toFixed(1)} Hz<br/>진폭: ${formatDecimal(value)}`
      },
    },
    xAxis: {
      type: 'category',
      name: 'Frequency (Hz)',
      nameLocation: 'middle',
      nameGap: 30,
      data: frequencies.map((f) => f.toFixed(0)),
      splitArea: { show: false },
      axisLabel: { color: '#949494', fontSize: 10, interval: Math.floor(frequencies.length / 10) },
    },
    yAxis: {
      type: 'category',
      name: 'Time',
      data: dateLabels,
      splitArea: { show: false },
      axisLabel: { color: '#949494', fontSize: 10 },
    },
    visualMap: {
      min: Number.isFinite(minAmp) ? minAmp : 0,
      max: Number.isFinite(maxAmp) ? maxAmp : 1,
      calculable: true,
      orient: 'vertical',
      right: 8,
      top: 'middle',
      inRange: { color: HEATMAP_COLORS },
      textStyle: { fontSize: 10 },
    },
    series: [
      {
        name: 'Amplitude',
        type: 'heatmap',
        data: heatmapData,
        progressive: 1000,
      },
    ],
  }
})
</script>

<style scoped lang="scss">
.heatmap-dialog__chart {
  display: flex;
  width: 100%;
  height: 440px;
}

.heatmap-dialog__empty {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
}
</style>
