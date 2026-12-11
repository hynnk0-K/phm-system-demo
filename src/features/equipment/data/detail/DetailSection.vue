<template>
  <SplitPanel
    class="detail-section"
    :initial-width="541"
    :min-start-width="480"
    :collapsed-start-width="measurementCollapsed ? COLLAPSED_MEASUREMENT_WIDTH : undefined"
  >
    <template #start>
      <!-- 접힌 측정 정보: 세로 띠에 펼치기 버튼만 둔다. -->
      <div v-if="measurementCollapsed" class="detail-section__collapsed">
        <AppButton
          variant="line"
          size="xs"
          icon
          :width="28"
          aria-label="측정 정보 펼치기"
          @click="measurementCollapsed = false"
        >
          <Icon name="chevron_right" :size="20" color="var(--color-primary-500)" />
        </AppButton>
        <Typography
          class="detail-section__collapsed-label"
          variant="label-sm-b"
          color="var(--color-neutral-gray-600)"
          nowrap
        >
          측정 정보
        </Typography>
      </div>
      <VibrationInfoPanel
        v-else-if="isVibration"
        class="detail-section__measurement"
        :vibration="vibration"
        :scalar="scalar"
        :loading="vibrationLoading"
        @collapse="measurementCollapsed = true"
      />
      <MeasurementInfoPanel
        v-else
        v-model:bucket="bucket"
        class="detail-section__measurement"
        :series="series"
        :loading="seriesLoading"
        @collapse="measurementCollapsed = true"
      />
    </template>
    <template #end>
      <VibrationDataPanel
        v-if="isVibration"
        class="detail-section__status"
        :vibration="vibration"
        :scalar="scalar"
        :summary="vibrationSummary"
        :kind="vmKind"
        :loading="vibrationLoading"
        :sensor-id="selection?.sensorId"
        :sensor-name="selection?.sensorName"
        @analyze="goToAnalysis"
      />
      <StatusDataPanel
        v-else
        class="detail-section__status"
        :diag-type-code="selection?.diagTypeCode"
        :default-title="defaultChartTitle"
        :series="series"
        :sensor-name="selection?.sensorName"
        :unit-code="unitCode"
        :load-range-summary="loadRangeSummary"
        :loading="seriesLoading"
        @analyze="goToAnalysis"
      />
    </template>
  </SplitPanel>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { AppButton, Icon, Typography } from '@/components/app'
import { SplitPanel } from '@/components/common/layout'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'
import { buildRouteQuery } from '@/utils/routeQuery'
import { toast } from '@/utils/toast'

import type { EquipmentDataSelection } from '../types'
import MeasurementInfoPanel from './process/MeasurementInfoPanel.vue'
import StatusDataPanel from './process/StatusDataPanel.vue'
import { useEquipmentDataDetail } from './useEquipmentDataDetail'
import VibrationDataPanel from './vibration/VibrationDataPanel.vue'
import VibrationInfoPanel from './vibration/VibrationInfoPanel.vue'

/**
 * 선택된 센서 1건의 상세 영역(측정 정보 + 상태/진동 데이터 + 다이얼로그).
 * 선택 소스(설비 목록 표 / 설비 도면)와 무관하게 selection + 기간만 받아 동작한다.
 */
const props = defineProps<{
  defaultChartTitle?: string
  selection?: EquipmentDataSelection
  periodStart: string
  periodEnd: string
}>()

const {
  isVibration,
  vmKind,
  bucket,
  series,
  seriesLoading,
  vibration,
  scalar,
  vibrationSummary,
  vibrationLoading,
  unitCode,
  loadRangeSummary,
} = useEquipmentDataDetail({
  selection: () => props.selection,
  periodStart: () => props.periodStart,
  periodEnd: () => props.periodEnd,
})

// 측정 정보를 접으면 상태 데이터(차트) 영역이 그만큼 넓어진다.
const COLLAPSED_MEASUREMENT_WIDTH = 36
const measurementCollapsed = ref(false)

const router = useRouter()
const mapNodeTreeStore = useMapNodeTreeStore()

// 선택한 센서를 데이터 분석 화면으로 넘긴다.
async function goToAnalysis(): Promise<void> {
  const { equipmentId, sensorId, stationNodeId } = props.selection ?? {}
  if (!equipmentId || !sensorId) {
    toast.warning('분석할 데이터를 먼저 선택해 주세요.')
    return
  }

  if (stationNodeId !== undefined) await mapNodeTreeStore.loadMapNodeTree()
  const chain = stationNodeId === undefined ? [] : mapNodeTreeStore.getMapNodeChain(stationNodeId)

  await router.push({
    name: 'equipment-analysis',
    query: buildRouteQuery({
      mainLine: chain.find((node) => node.nodeType === 'MAINLINE')?.id,
      subLine: chain.find((node) => node.nodeType === 'SUBLINE')?.id,
      station: stationNodeId,
      equipmentId,
      sensorIds: sensorId,
      periodStart: props.periodStart,
      periodEnd: props.periodEnd,
    }),
  })
}
</script>

<style scoped lang="scss">
.detail-section {
  flex: 1 1 0;
  min-height: 0;

  &__measurement {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
  }

  &__status {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
  }

  &__collapsed {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding-top: 8px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-border);
    border-radius: 8px;
  }

  &__collapsed-label {
    writing-mode: vertical-rl;
  }
}
</style>
