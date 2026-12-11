<template>
  <FilterBar resettable @reset="emit('reset')" @search="emit('search')">
    <MapNodeCascadeSelects
      station-label="호기"
      :filters="filters"
      require-parent-selection
      @update-filter="(key, value) => emit('update-filter', key, value)"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { FilterBar, MapNodeCascadeSelects } from '@/components/common/filter'

import type { EquipmentInfoFilterKey } from '../types'

defineProps<{
  filters: Record<EquipmentInfoFilterKey, string>
}>()

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: EquipmentInfoFilterKey, value: string]
}>()
</script>
