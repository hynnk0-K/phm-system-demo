<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.nodeId"
      label="노드아이디"
      placeholder="검색"
      :width="160"
      @update:model-value="emit('update-filter', 'nodeId', $event)"
    />
    <AppSelect
      :model-value="filters.historyType"
      label="이력타입"
      placeholder="선택"
      clearable
      :width="140"
      :options="historyTypeOptions"
      @update:model-value="emit('update-filter', 'historyType', toFilterValue($event))"
    />
    <AppDateRangePicker
      :model-value="[filters.changedFrom, filters.changedTo]"
      start-label="변경 기간"
      @update:model-value="onPeriodChange"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppDateRangePicker, AppInput, AppSelect } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import { FilterBar } from '@/components/common/filter'

import type { MapNodeHistoryFilterKey, MapNodeHistoryFilters } from './types'

defineProps<{
  filters: MapNodeHistoryFilters
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: MapNodeHistoryFilterKey, value: string]
}>()

const historyTypeOptions = [
  { label: '변경', value: 'UPDATE' },
  { label: '삭제', value: 'DELETE' },
]

function toFilterValue(value: string | number | undefined): string {
  return value === undefined ? '' : String(value)
}

function onPeriodChange(value: AppDateRangeValue): void {
  emit('update-filter', 'changedFrom', value[0] ?? '')
  emit('update-filter', 'changedTo', value[1] ?? '')
}
</script>
