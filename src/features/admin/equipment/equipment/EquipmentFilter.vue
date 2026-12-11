<template>
  <FilterBar resettable @reset="emit('reset')" @search="emit('search')">
    <MapNodeCascadeSelects
      station-label="호기명"
      :filters="filters"
      :multiple="false"
      include-unit
      require-parent-selection
      @update-filter="(key, value) => emit('update-filter', key, value)"
      @update-unit="emit('update-filter', 'unit', $event)"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { FilterBar, MapNodeCascadeSelects, type MapNodeFilterKey } from '@/components/common/filter'

export type EquipmentFilterKey = MapNodeFilterKey | 'unit'
export type EquipmentFilters = Record<EquipmentFilterKey, string>

defineProps<{
  filters: EquipmentFilters
}>()

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: EquipmentFilterKey, value: string]
}>()
</script>
