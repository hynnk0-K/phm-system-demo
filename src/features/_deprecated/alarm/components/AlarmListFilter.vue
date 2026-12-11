<template>
  <div class="alarm-list-filter">
    <div class="alarm-list-filter__fields">
      <div class="alarm-list-filter__period">
        <Typography as="span" variant="body-xs-r" color="var(--color-neutral-gray-600)">
          기간
        </Typography>
        <AppSegmentedTabs
          :model-value="periodType"
          :items="periodTypeItems"
          @update:model-value="emit('update-period-type', $event)"
        />
      </div>

      <AppDateRangePicker
        :model-value="period"
        @update:model-value="emit('update-period', $event)"
      />

      <AppSelect
        :model-value="filters.equipmentScope"
        class="alarm-list-filter__select"
        label="샵"
        placeholder="검색"
        clearable
        :width="160"
        :options="equipmentScopeOptions"
        @update:model-value="emit('update-filter', 'equipmentScope', toFilterValue($event))"
      />

      <AppSelect
        :model-value="filters.processScope"
        class="alarm-list-filter__select"
        label="공정"
        placeholder="검색"
        clearable
        :width="160"
        :options="processScopeOptions"
        @update:model-value="emit('update-filter', 'processScope', toFilterValue($event))"
      />
    </div>

    <div class="alarm-list-filter__action">
      <AppButton @click="emit('search')">조회</AppButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  AppButton,
  AppDateRangePicker,
  AppSegmentedTabs,
  AppSelect,
  Typography,
} from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'

import type { AlarmFilterKey, AlarmPeriodType } from '../types'

defineProps<{
  filters: Record<AlarmFilterKey, string>
  periodType: AlarmPeriodType
  period: AppDateRangeValue
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: AlarmFilterKey, value: string]
  'update-period-type': [value: AlarmPeriodType]
  'update-period': [value: AppDateRangeValue]
}>()

const periodTypeItems: { label: string; value: AlarmPeriodType }[] = [
  { label: '일별', value: 'daily' },
  { label: '주별', value: 'weekly' },
  { label: '월별', value: 'monthly' },
]

// TODO: 실제 설비/공정 목록 API 연결 (현재는 표시용 mock)
const equipmentScopeOptions = [
  { label: '전국', value: '전국' },
  { label: '조립', value: '조립' },
  { label: '활성화', value: '활성화' },
]

const processScopeOptions = [
  { label: '공정1', value: '공정1' },
  { label: '공정2', value: '공정2' },
  { label: '공정3', value: '공정3' },
]

function toFilterValue(value: string | number | undefined): string {
  return value === undefined ? '' : String(value)
}
</script>

<style scoped lang="scss">
.alarm-list-filter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  width: 100%;
  min-width: 0;

  &__fields {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  &__period {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  &__select {
    flex-shrink: 0;
  }

  &__action {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-shrink: 0;
  }
}
</style>
