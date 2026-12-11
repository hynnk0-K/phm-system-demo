<template>
  <ContentSection class="vibration-data-panel">
    <template #header-left>
      <div class="vibration-data-panel__title-group">
        <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)" line-height="1">
          진동 데이터
        </Typography>
        <template v-if="sensorName">
          <span class="vibration-data-panel__title-dot" aria-hidden="true" />
          <Typography variant="label-lg-m" color="var(--color-primary-500)" line-height="1">
            {{ sensorName }}
          </Typography>
        </template>
      </div>
    </template>

    <template #header-right>
      <!-- Heatmap·3D Plot은 스펙트럼(진동) 타입에서만 노출 (scalar/skip/unknown 숨김) -->
      <SpectrumActions v-if="kind === 'vibration' && sensorId" :sensor-id="sensorId" />
      <AppButton size="xs" variant="line" tone="primary" @click="emit('analyze')">
        데이터 분석
      </AppButton>
    </template>

    <VibrationSeriesPanel
      :sensor-id="sensorId"
      :kind="kind ?? 'skip'"
      :trend="vibration"
      :scalar="scalar"
      :summary="summary"
      :loading="loading"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import type {
  IncreaseCheckResponse,
  TrendSpeedResponse,
  VmTrendResponse,
} from '@/apis/plcData/vmDataApi'
import { AppButton, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'

import SpectrumActions from '../../../components/vibration/SpectrumActions.vue'
import VibrationSeriesPanel from '../../../components/vibration/VibrationSeriesPanel.vue'
import type { VmChartKind } from '../../../components/vibration/vmChartKind'

defineProps<{
  // 진동(VM) 트렌드 — F5Amp 시계열 + 스펙트럼 마커
  vibration?: VmTrendResponse
  // 스칼라(속도/부하/온도) 트렌드 (/vm-trend-speed)
  scalar?: TrendSpeedResponse
  // 단일 센서 요약(평균진동/추세) — /vm-increase-check
  summary?: IncreaseCheckResponse
  // 차트 종류 (진동/스칼라/차트없음)
  kind?: VmChartKind
  loading?: boolean
  // 선택 행의 센서 ID (스펙트럼·Heatmap·3D Plot 조회용)
  sensorId?: number
  // 헤더에 표시할 데이터(센서)명 (선택 행 기준)
  sensorName?: string
}>()

const emit = defineEmits<{
  analyze: []
}>()
</script>

<style scoped lang="scss">
.vibration-data-panel {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;

  &__title-group {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__title-dot {
    flex-shrink: 0;
    width: 2px;
    height: 2px;
    border-radius: 50%;
    background: var(--color-neutral-gray-900);
  }
}
</style>
