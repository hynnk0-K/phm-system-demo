<template>
  <ContentSection class="chart-card">
    <template #header-left>
      <div ref="title" class="chart-card__title">
        <!-- 카드 순서 이동 핸들. 드래그는 부모의 VueDraggable 이 이 클래스를 잡아 처리한다. -->
        <span class="chart-card__handle" role="button" aria-label="카드 순서 이동">
          <Icon name="drag_indicator" :size="16" color="var(--color-neutral-gray-500)" />
        </span>

        <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)" nowrap>
          {{ chart.equipmentName }}
        </Typography>
        <span class="chart-card__dot" aria-hidden="true" />
        <Typography variant="label-lg-m" color="var(--color-primary-500)" nowrap>
          {{ chart.sensorName }}
        </Typography>
        <AppBadge variant="info" :label="chart.diagTypeName" />
      </div>
    </template>

    <template #header-right>
      <div ref="actions">
        <!-- 진동은 집계 단위 대신 Heatmap·3D Plot 진입을 둔다. (스펙트럼이 있는 타입만) -->
        <SpectrumActions v-if="kind === 'vibration'" :sensor-id="chart.sensorId" />

        <!-- 집계 단위는 첫 응답에서 확정되므로 그전에는 감춘다. (잘못된 값이 선택된 것처럼 보이지 않게) -->
        <BucketSelect
          v-else-if="!isVibration && chart.series"
          :model-value="chart.bucket"
          :items="DATA_BUCKET_ITEMS"
          @update:model-value="(bucket) => emit('update-bucket', chart.sensorId, bucket)"
        />
      </div>
    </template>

    <VibrationSeriesPanel
      v-if="isVibration"
      :sensor-id="chart.sensorId"
      :kind="kind ?? 'skip'"
      :trend="chart.trend"
      :scalar="chart.scalar"
      :summary="chart.summary"
      :loading="chart.loading"
      :chart-height="CHART_HEIGHT"
    />
    <SensorSeriesPanel
      v-else
      :series="chart.series"
      :value-label="chart.sensorName"
      :loading="chart.loading"
      :chart-height="CHART_HEIGHT"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'

import { AppBadge, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { DATA_BUCKET_ITEMS, type DataBucket } from '@/constants/dataBucket'

import BucketSelect from '../../components/BucketSelect.vue'
import SensorSeriesPanel from '../../components/SensorSeriesPanel.vue'
import SpectrumActions from '../../components/vibration/SpectrumActions.vue'
import VibrationSeriesPanel from '../../components/vibration/VibrationSeriesPanel.vue'
import { chartKindOf, isVibrationChart, type MultiDataChart } from './useMultiDataCharts'

// 카드가 여러 개 쌓이는 화면이라 차트 높이를 고정한다.
const CHART_HEIGHT = 285

const props = defineProps<{
  chart: MultiDataChart
}>()

const isVibration = computed(() => isVibrationChart(props.chart))
const kind = computed(() => chartKindOf(props.chart))

const emit = defineEmits<{
  'update-bucket': [sensorId: number, bucket: DataBucket]
  'header-width': [sensorId: number, width: number]
}>()

const title = useTemplateRef<HTMLDivElement>('title')
const actions = useTemplateRef<HTMLDivElement>('actions')
useResizeObserver([title, actions], () => {
  if (!title.value || !actions.value) return

  // ContentSection 헤더의 좌우 슬롯 사이 간격까지 포함한다.
  const width =
    title.value.getBoundingClientRect().width + actions.value.getBoundingClientRect().width
  emit('header-width', props.chart.sensorId, Math.ceil(width + 24))
})
</script>

<style scoped lang="scss">
.chart-card {
  gap: 16px;
  // 카드가 쌓여도 눌리지 않고 제 높이를 지킨다. (넘치면 바깥 영역이 스크롤)
  flex-shrink: 0;

  &__handle {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    padding: 0;
    border: 0;
    background: none;
    cursor: grab;

    &:active {
      cursor: grabbing;
    }
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    width: max-content;
  }

  // 설비명과 데이터명 사이 구분점
  &__dot {
    flex-shrink: 0;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-500);
    border-radius: 50%;
  }
}
</style>
