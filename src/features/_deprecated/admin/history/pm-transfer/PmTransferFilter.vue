<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.equipmentName"
      label="설비명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'equipmentName', $event)"
    />
    <AppInput
      :model-value="filters.equipmentNumber"
      label="설비번호"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'equipmentNumber', $event)"
    />
    <AppInput
      :model-value="filters.userName"
      label="사용자명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'userName', $event)"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppInput } from '@/components/app'
import { FilterBar } from '@/components/common/filter'

import type { PmTransferFilterKey, PmTransferFilters } from './types'

defineProps<{
  filters: PmTransferFilters
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: PmTransferFilterKey, value: string]
}>()
</script>
