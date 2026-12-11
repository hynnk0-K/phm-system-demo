<template>
  <div class="vibration-series-panel">
    <div
      class="vibration-series-panel__chart"
      :style="chartHeight ? { flex: `0 0 ${chartHeight}px` } : undefined"
    >
      <AppSkeleton v-if="loading" variant="image" />
      <Chart
        v-else-if="kind === 'vibration' && hasTrendData"
        zoom
        :option="trendOption"
        @point-click="handlePointClick"
      />
      <Chart v-else-if="kind === 'scalar' && scalar?.data?.length" zoom :option="scalarOption" />
      <div v-else class="vibration-series-panel__empty">
        <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
          데이터가 없습니다.
        </Typography>
      </div>
    </div>

    <!-- 평균진동/변동합계는 진동 지표라 vibration 타입에서만 표시 (scalar/skip/unknown 숨김) -->
    <div v-if="kind === 'vibration'" class="vibration-series-panel__table" role="table">
      <div class="vibration-series-panel__row vibration-series-panel__row--head" role="row">
        <div
          v-for="item in summaryItems"
          :key="item.label"
          class="vibration-series-panel__cell vibration-series-panel__cell--head"
          role="columnheader"
        >
          <Typography variant="body-md-b" color="var(--color-neutral-black)">
            {{ item.label }}
          </Typography>
        </div>
      </div>
      <div class="vibration-series-panel__row vibration-series-panel__row--body" role="row">
        <div
          v-for="item in summaryItems"
          :key="item.label"
          class="vibration-series-panel__cell"
          role="cell"
        >
          <AppSkeleton v-if="loading" :rows="1" />
          <Typography v-else variant="label-md-r" color="var(--color-neutral-black)">
            {{ item.value }}
          </Typography>
        </div>
      </div>
    </div>

    <SpectrumDialog v-model="spectrumOpen" :spectra="spectra" :loading="spectraLoading" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  getVmSpectrum,
  type IncreaseCheckResponse,
  type SpectrumDetailResponse,
  type TrendSpeedResponse,
  type VmTrendResponse,
} from '@/apis/plcData/vmDataApi'
import { AppSkeleton, Typography } from '@/components/app'
import { Chart } from '@/components/common/chart'
import { callApi } from '@/utils/api/callApi'

import { SPECTRUM_SERIES_NAME, toScalarTrendChartOption, toVmTrendChartOption } from './chartOption'
import SpectrumDialog from './SpectrumDialog.vue'
import type { VmChartKind } from './vmChartKind'

/**
 * 진동 센서 1개의 트렌드 차트 + 평균진동/변동합계 요약표.
 * 설비 데이터 조회와 설비 데이터 다중조회가 같은 본문을 쓰므로 여기로 모았다.
 * (비진동 센서의 대응 컴포넌트는 SensorSeriesPanel)
 * 제목·액션은 화면마다 다르므로 이 컴포넌트가 갖지 않는다.
 */
const props = defineProps<{
  sensorId?: number
  // 노드 타입으로 가른 차트 종류. vibration 만 스펙트럼·요약표를 갖는다.
  kind: VmChartKind
  // 진동(VM) 트렌드 — F5Amp 시계열 + 스펙트럼 마커 (/vm-trend)
  trend?: VmTrendResponse
  // 스칼라(속도/부하/온도) 트렌드 (/vm-trend-speed)
  scalar?: TrendSpeedResponse
  // 평균진동/추세 요약 (/vm-increase-check)
  summary?: IncreaseCheckResponse
  loading?: boolean
  /** 차트 높이(px). 미지정이면 남는 높이를 채운다. */
  chartHeight?: number
}>()

const spectrumOpen = ref(false)
const spectra = ref<SpectrumDetailResponse>()
const spectraLoading = ref(false)

const hasTrendData = computed(() => (props.trend?.series?.points?.length ?? 0) > 0)

// 차트 아래 요약 표 2칸. change 는 서버가 "up" | "down" | "normal" 로 판정해 내려준다.
const summaryItems = computed(() => [
  { label: '평균진동', value: props.summary?.vibration ?? '' },
  { label: '변동 합계', value: props.summary?.change ?? '' },
])

const trendOption = computed(() => toVmTrendChartOption(props.trend))
const scalarOption = computed(() => toScalarTrendChartOption(props.scalar))

// Spectrum 마커 클릭 → 해당 측정의 FFT 스펙트럼을 다이얼로그로 연다.
function handlePointClick(payload: { seriesName?: string; data: unknown }): void {
  if (payload.seriesName !== SPECTRUM_SERIES_NAME) return
  const idMeasurement = readIdMeasurement(payload.data)
  if (idMeasurement !== undefined) loadSpectrum(idMeasurement)
}

function readIdMeasurement(data: unknown): number | undefined {
  if (typeof data !== 'object' || data === null || !('idMeasurement' in data)) return undefined
  const value = data.idMeasurement
  return typeof value === 'number' ? value : undefined
}

async function loadSpectrum(idMeasurement: number): Promise<void> {
  spectrumOpen.value = true
  spectra.value = undefined

  const sensorId = props.sensorId
  if (!sensorId) return

  spectraLoading.value = true
  try {
    const result = await callApi(() => getVmSpectrum({ sensorId, idMeasurement }), {
      errorToast: { text: '스펙트럼 데이터를 불러오지 못했습니다.' },
    })
    spectra.value = result ?? undefined
  } finally {
    spectraLoading.value = false
  }
}
</script>

<style scoped lang="scss">
.vibration-series-panel {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;

  &__chart {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    display: flex;
    overflow: hidden;
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
  }

  &__empty {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
  }

  &__table {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 62px;
    overflow: hidden;
    background: var(--color-secondary-navy-200);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
  }

  &__row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;

    &--head {
      height: 30px;
    }

    &--body {
      height: 32px;
    }
  }

  &__cell {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    overflow: hidden;
    padding: 4px 8px;
    background: var(--color-neutral-gray-120);
    border-right: 1px solid var(--color-neutral-gray-300);
    border-bottom: 1px solid var(--color-neutral-gray-300);

    &:last-child {
      border-right: 0;
    }

    &--head {
      height: 30px;
      padding: 0 8px;
      background: var(--color-secondary-navy-300);
    }
  }
}
</style>
