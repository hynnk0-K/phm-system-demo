<template>
  <AppModal
    :model-value="modelValue"
    title="Spectrum Graph"
    width="960px"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="spectrum-dialog__chart">
      <AppSkeleton v-if="loading" variant="image" />
      <div v-else-if="isEmpty" class="spectrum-dialog__empty">
        <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
          데이터가 없습니다.
        </Typography>
      </div>
      <Chart v-else zoom :option="chartOption" />
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { SpectrumDetailResponse } from '@/apis/plcData/vmDataApi'
import { AppModal, AppSkeleton, Typography } from '@/components/app'
import { Chart, type ChartOption } from '@/components/common/chart'
import { formatDecimal } from '@/utils/number'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    spectra?: SpectrumDetailResponse
    loading?: boolean
  }>(),
  {
    spectra: undefined,
    loading: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const isEmpty = computed(() => (props.spectra?.data?.length ?? 0) === 0)

const chartOption = computed<ChartOption>(() => {
  const points = props.spectra?.data ?? []

  return {
    animation: false,
    grid: { top: 24, right: 32, bottom: 48, left: 56 },
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value: number | string) => formatDecimal(Number(value)),
    },
    xAxis: {
      type: 'value',
      min: 0,
      name: 'Frequency (Hz)',
      nameLocation: 'middle',
      nameGap: 32,
      nameTextStyle: {
        color: '#555555',
        fontSize: 12,
      },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfdfdf' } },
      axisLabel: { color: '#949494', fontSize: 10 },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#949494', fontSize: 10 },
      splitLine: { lineStyle: { color: '#efefef' } },
    },
    series: [
      {
        name: 'Spectrum',
        type: 'line',
        data: points.map((point) => [point.x ?? 0, point.y ?? 0]),
        symbol: 'none',
        lineStyle: { color: '#1c63cd', width: 1 },
        itemStyle: { color: '#1c63cd' },
      },
    ],
  }
})
</script>

<style scoped lang="scss">
.spectrum-dialog__chart {
  display: flex;
  width: 100%;
  height: 440px;
}

.spectrum-dialog__empty {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
}
</style>
