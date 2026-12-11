<template>
  <FilterBar resettable @reset="emit('reset')" @search="emit('search')">
    <AppInput
      :model-value="filters.plcId"
      label="PLC ID"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'plcId', $event)"
    />
    <AppInput
      :model-value="filters.location"
      label="위치"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'location', $event)"
    />
    <AppInput
      :model-value="filters.equipment"
      label="장비"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'equipment', $event)"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppInput } from '@/components/app'
import { FilterBar } from '@/components/common/filter'

import type { PlcBackupFilterKey, PlcBackupFilters } from '../types'

defineProps<{
  filters: PlcBackupFilters
}>()

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: PlcBackupFilterKey, value: string]
}>()
</script>
