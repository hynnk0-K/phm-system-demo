<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.i18nCode"
      label="다국어코드"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'i18nCode', $event)"
    />
    <AppInput
      :model-value="filters.i18nName"
      label="다국어명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'i18nName', $event)"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppInput } from '@/components/app'
import { FilterBar } from '@/components/common/filter'

export interface I18nFilters {
  i18nCode: string
  i18nName: string
}

defineProps<{
  filters: I18nFilters
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: keyof I18nFilters, value: string]
}>()
</script>
