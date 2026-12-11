<template>
  <FilterBar @reset="emit('reset')" @search="emit('search')">
    <AppInput
      :model-value="filters.systemName"
      label="시스템명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'systemName', $event)"
    />
    <AppInput
      :model-value="filters.systemId"
      label="시스템ID"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'systemId', $event)"
    />
    <AppInput
      :model-value="filters.systemType"
      label="시스템분류"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'systemType', $event)"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppInput } from '@/components/app'
import { FilterBar } from '@/components/common/filter'

import type { SystemConnectionFilterKey, SystemConnectionFilters } from '../types'

defineProps<{
  filters: SystemConnectionFilters
}>()

const emit = defineEmits<{
  search: []
  reset: []
  'update-filter': [key: SystemConnectionFilterKey, value: string]
}>()
</script>
