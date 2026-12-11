<template>
  <AppModal
    :model-value="modelValue"
    title="캔들차트 변경"
    :width="320"
    :confirm-disabled="selectedIndex === undefined"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="handleConfirm"
  >
    <div class="candle-series-modal">
      <Typography
        class="candle-series-modal__notice"
        variant="body-md-m"
        color="var(--color-neutral-gray-900)"
      >
        데이터비교 차트에서는 한 항목만<br />캔들차트로 변경 가능합니다.
      </Typography>

      <AppSelect
        :model-value="selectedIndex"
        :options="options"
        placeholder="선택"
        full-width
        @update:model-value="handleSelect"
      />
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { AppModal, AppSelect, Typography } from '@/components/app'

import type { AnalysisChartSeries } from '../composables/useAnalysisCharts'

const props = defineProps<{
  modelValue: boolean
  series: AnalysisChartSeries[]
  // 기간비교 카드. 시리즈가 기간이라 옵션 라벨이 달라진다.
  periodCompare?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
  confirm: [seriesIndex: number]
}>()

const selectedIndex = ref<number>()

// 다시 열 때 이전 선택이 남지 않게 초기화한다.
watch(
  () => props.modelValue,
  (open) => {
    if (open) selectedIndex.value = undefined
  },
)

// 기간비교는 같은 센서의 기간이 나뉜 것이라 설비·데이터명이 모두 같다. 기간 문자열로 구분한다.
// 값도 센서 ID 로는 겹치므로 시리즈 순서를 쓴다.
const options = computed(() =>
  props.series.map((item, index) => ({
    label: props.periodCompare
      ? `기간${index + 1} · ${item.label}`
      : `${item.equipmentName} · ${item.sensorName}`,
    value: index,
  })),
)

function handleSelect(value: string | number | undefined): void {
  selectedIndex.value = typeof value === 'number' ? value : undefined
}

function handleConfirm(): void {
  if (selectedIndex.value === undefined) return

  emit('confirm', selectedIndex.value)
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.candle-series-modal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 8px 0;

  &__notice {
    text-align: center;
  }
}
</style>
