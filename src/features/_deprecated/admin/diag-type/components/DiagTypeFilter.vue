<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.stationName"
      label="호기명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'stationName', $event)"
    />
    <AppInput
      :model-value="filters.equipmentName"
      label="설비명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'equipmentName', $event)"
    />
    <AppSelect
      :model-value="filters.typeCode"
      :options="diagTypeOptions"
      label="진단타입"
      placeholder="검색"
      :width="200"
      clearable
      @update:model-value="emit('update-filter', 'typeCode', String($event ?? ''))"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppInput, AppSelect } from '@/components/app'
import { FilterBar } from '@/components/common/filter'
import { useCodeOptions } from '@/composables/useCodeOptions'

export interface DiagTypeFilters {
  stationName: string
  equipmentName: string
  typeCode: string
}

defineProps<{
  filters: DiagTypeFilters
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: keyof DiagTypeFilters, value: string]
}>()

const { options: diagTypeOptions } = useCodeOptions('EQUIPMENT_DIAG_TYPE')
</script>
