<template>
  <div class="statistics-filter">
    <div class="statistics-filter__group">
      <AppButton variant="line" size="sm" :width="65" @click="emit('tag-setting')">
        태그 설정
      </AppButton>
    </div>
    <div class="statistics-filter__group">
      <Typography variant="label-sm-r" color="var(--color-neutral-gray-600)">기간</Typography>
      <AppButtonGroup v-model="period" :items="periodOptions" size="sm" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { AppButton, AppButtonGroup, Typography } from '@/components/app'

export type StatisticsPeriodValue = '1d' | '5d' | '1m' | '3m' | '1y' | '5y'

const period = defineModel<StatisticsPeriodValue>('period', { required: true })

const emit = defineEmits<{
  'tag-setting': []
}>()

const periodOptions: { label: string; value: StatisticsPeriodValue }[] = [
  { label: '1일', value: '1d' },
  { label: '5일', value: '5d' },
  { label: '1개월', value: '1m' },
  { label: '3개월', value: '3m' },
  { label: '1년', value: '1y' },
  { label: '5년', value: '5y' },
]
</script>

<style scoped lang="scss">
.statistics-filter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  min-width: 0;

  &__group {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }
}
</style>
