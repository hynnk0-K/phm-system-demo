<template>
  <FilterBar @search="emit('search')">
    <AppSelect
      :model-value="filters.sensorBulkId"
      label="센서벌크"
      placeholder="선택"
      clearable
      :width="280"
      :options="sensorBulkOptions"
      @update:model-value="emit('update-filter', 'sensorBulkId', toFilterValue($event))"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppSelect } from '@/components/app'
import { FilterBar } from '@/components/common/filter'

defineProps<{
  filters: { sensorBulkId: string }
  sensorBulkOptions: { label: string; value: string }[]
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: 'sensorBulkId', value: string]
}>()

function toFilterValue(value: string | number | undefined): string {
  return value === undefined ? '' : String(value)
}
</script>
