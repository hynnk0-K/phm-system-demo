<template>
  <FilterBar @search="emit('search')">
    <AppSelect
      :model-value="filters.sensorId"
      label="센서"
      placeholder="선택"
      clearable
      :width="280"
      :options="sensorOptions"
      @update:model-value="emit('update-filter', 'sensorId', toFilterValue($event))"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppSelect } from '@/components/app'
import { FilterBar } from '@/components/common/filter'

defineProps<{
  filters: { sensorId: string }
  sensorOptions: { label: string; value: string }[]
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: 'sensorId', value: string]
}>()

function toFilterValue(value: string | number | undefined): string {
  return value === undefined ? '' : String(value)
}
</script>
