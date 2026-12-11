<template>
  <AppButton size="xs" variant="line" tone="primary" @click="handleOpenHeatmap">Heatmap</AppButton>
  <AppButton size="xs" variant="line" tone="primary" @click="handleOpenThreeD">3D Plot</AppButton>

  <HeatmapDialog v-model="heatmapOpen" :spectrum-series="spectrumSeries" :loading="loading" />
  <ThreeDPlotDialog
    v-if="threeDOpen"
    v-model="threeDOpen"
    :spectrum-series="spectrumSeries"
    :loading="loading"
  />
</template>

<script setup lang="ts">
import { defineAsyncComponent, ref, watch } from 'vue'

import { getVmSpectrumSeries, type SpectrumSeriesResponse } from '@/apis/plcData/vmDataApi'
import { AppButton } from '@/components/app'
import { callApi } from '@/utils/api/callApi'

import HeatmapDialog from './HeatmapDialog.vue'

// 3D Plot은 echarts-gl(무거움)을 쓰므로 열 때만 lazy-load
const ThreeDPlotDialog = defineAsyncComponent(() => import('./ThreeDPlotDialog.vue'))

/**
 * 진동 센서의 Heatmap / 3D Plot 진입 버튼과 다이얼로그.
 * 두 다이얼로그가 같은 응답(/vm-spectrum-series)을 공유하므로 한 번만 조회해 들고 있는다.
 */
const props = defineProps<{
  sensorId: number
}>()

const heatmapOpen = ref(false)
const threeDOpen = ref(false)
const spectrumSeries = ref<SpectrumSeriesResponse>()
const loading = ref(false)

// 대상이 바뀌면 캐시를 버린다. 다음에 열 때 새 센서로 다시 조회한다.
watch(
  () => props.sensorId,
  () => {
    spectrumSeries.value = undefined
  },
)

async function handleOpenHeatmap(): Promise<void> {
  heatmapOpen.value = true
  await ensureSpectrumSeries()
}

async function handleOpenThreeD(): Promise<void> {
  threeDOpen.value = true
  await ensureSpectrumSeries()
}

async function ensureSpectrumSeries(): Promise<void> {
  if (spectrumSeries.value || !props.sensorId) return

  loading.value = true
  try {
    const result = await callApi(() => getVmSpectrumSeries({ sensorId: props.sensorId }), {
      errorToast: { text: '3D/Heatmap 데이터를 불러오지 못했습니다.' },
    })
    spectrumSeries.value = result ?? undefined
  } finally {
    loading.value = false
  }
}
</script>
