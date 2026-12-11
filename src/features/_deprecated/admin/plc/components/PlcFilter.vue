<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.plcId"
      label="PLC ID"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'plcId', $event)"
    />
    <AppInput
      :model-value="filters.assetId"
      label="Asset ID/명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'assetId', $event)"
    />
    <AppInput
      :model-value="filters.systemId"
      label="System ID/명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'systemId', $event)"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppInput } from '@/components/app'
import { FilterBar } from '@/components/common/filter'

import type { PlcFilterKey, PlcFilters } from '../types'

defineProps<{
  filters: PlcFilters
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: PlcFilterKey, value: string]
}>()
</script>
