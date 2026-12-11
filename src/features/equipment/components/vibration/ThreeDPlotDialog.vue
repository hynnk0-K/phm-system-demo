<template>
  <AppModal
    :model-value="modelValue"
    title="3D Plot"
    width="960px"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="threed-dialog__chart">
      <AppSkeleton v-if="loading" variant="image" />
      <div v-else-if="isEmpty" class="threed-dialog__empty">
        <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
          데이터가 없습니다.
        </Typography>
      </div>
      <Chart v-else :option="chartOption" />
    </div>
  </AppModal>
</template>

<script setup lang="ts">
// echarts-gl: line3D/grid3D 등 3D 차트 타입을 전역 등록 (side-effect import)
import 'echarts-gl'

import { computed } from 'vue'

import type { SpectrumSeriesResponse } from '@/apis/plcData/vmDataApi'
import { AppModal, AppSkeleton, Typography } from '@/components/app'
import { Chart, type ChartOption } from '@/components/common/chart'
import { formatDate } from '@/utils/date'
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

// 시점별 라인 색 (categorical 팔레트)
const CATEGORICAL = [
  '#1f77b4', // 파랑
  '#ff7f0e', // 주황
  '#2ca02c', // 초록
  '#d62728', // 빨강
  '#9467bd', // 보라
  '#8c564b', // 갈색
  '#e377c2', // 분홍
  '#7f7f7f', // 회색
  '#bcbd22', // 올리브
  '#17becf', // 시안
]

const chartOption = computed<ChartOption>(() => {
  const items = props.spectrumSeries?.items ?? []

  // 시점별 라인 (x=날짜, y=주파수, z=진폭)
  const series = items.map((item, i) => {
    const date = formatDate(item.measDate ?? '')
    return {
      type: 'line3D',
      name: date,
      data: (item.points ?? []).map((point) => [date, point.x ?? 0, point.y ?? 0]),
      lineStyle: {
        color: CATEGORICAL[i % CATEGORICAL.length],
        width: 2,
      },
    }
  })

  return {
    tooltip: {
      formatter: (params: { value: [string, number, number] }) => {
        const [ts, freq, amp] = params.value
        return `x: ${ts}<br/>y: ${freq.toFixed(1)}<br/>z: ${formatDecimal(amp)}`
      },
    },
    xAxis3D: {
      type: 'category',
      name: 'x',
      nameGap: 40,
    },
    yAxis3D: {
      type: 'value',
      name: 'y',
      nameGap: 30,
    },
    zAxis3D: {
      type: 'value',
      name: 'z',
      nameGap: 35,
    },
    grid3D: {
      top: -40,
      left: 8,
      right: 8,
      bottom: 56,
      boxWidth: 190,
      boxHeight: 100,
      boxDepth: 100,
      viewControl: { distance: 255, alpha: 24, beta: 38, center: [0, -14, 0] },
    },
    series,
  }
})
</script>

<style scoped lang="scss">
.threed-dialog__chart {
  display: flex;
  width: 100%;
  height: 440px;
}

.threed-dialog__empty {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
}
</style>
