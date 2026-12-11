<template>
  <AppModal
    :model-value="modelValue"
    :width="1180"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <div class="candle-chart-modal__header">
        <div class="candle-chart-modal__title">
          <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)" nowrap>
            {{ series?.diagTypeName }}
          </Typography>
          <span class="candle-chart-modal__dot" aria-hidden="true" />
          <Typography variant="label-lg-m" color="var(--color-primary-500)" nowrap>
            {{ series?.equipmentName }}
          </Typography>
          <AppBadge variant="info" :label="series?.sensorName ?? ''" />
        </div>

        <BucketSelect
          :model-value="bucket"
          :items="CANDLE_BUCKET_ITEMS"
          @update:model-value="handleBucketChange"
        />
      </div>
    </template>

    <div class="candle-chart-modal__chart">
      <Chart zoom :option="chartOption" />
      <div v-if="loading" class="candle-chart-modal__loading">
        <AppSkeleton variant="image" />
      </div>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { PlcCandlePointResponse } from '@/apis/plcData/plcDataApi'
import { AppBadge, AppModal, AppSkeleton, Typography } from '@/components/app'
import { Chart } from '@/components/common/chart'
import { CANDLE_BUCKET_ITEMS, type DataBucket, toCandleBucket } from '@/constants/dataBucket'

import BucketSelect from '../../components/BucketSelect.vue'
import { toCandleChartOption } from '../chartOption'
import type { AnalysisChartSeries } from '../composables/useAnalysisCharts'

const props = defineProps<{
  modelValue: boolean
  // 겹쳐보기 카드에서 고른 항목 하나
  series?: AnalysisChartSeries
  // 카드가 보고 있던 집계 단위. 캔들은 raw 를 지원하지 않아 열 때 올려 잡는다.
  bucket: DataBucket
  load: (sensorId: number, bucket: DataBucket) => Promise<PlcCandlePointResponse[]>
}>()

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
}>()

const bucket = ref<DataBucket>(toCandleBucket(props.bucket))
const candles = ref<PlcCandlePointResponse[]>([])
const loading = ref(false)

watch(
  () => [props.modelValue, props.series?.sensorId] as const,
  ([open]) => {
    if (!open) return

    bucket.value = toCandleBucket(props.bucket)
    loadCandles()
  },
  { immediate: true },
)

const chartOption = computed(() =>
  toCandleChartOption(candles.value, props.series?.sensorName ?? ''),
)

function handleBucketChange(value: DataBucket): void {
  bucket.value = value
  loadCandles()
}

async function loadCandles(): Promise<void> {
  const sensorId = props.series?.sensorId
  if (!sensorId) return

  loading.value = true
  try {
    candles.value = await props.load(sensorId, bucket.value)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.candle-chart-modal {
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: 1 1 auto;
    gap: 16px;
    min-width: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  // 진단타입과 설비명 사이 구분점
  &__dot {
    flex-shrink: 0;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-500);
    border-radius: 50%;
  }

  &__chart {
    position: relative;
    height: 333px;
  }

  &__loading {
    position: absolute;
    inset: 0;
    background-color: var(--color-neutral-white);
  }
}
</style>
