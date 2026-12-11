<template>
  <FilterBar @search="emit('search')">
    <AppSelect
      :model-value="filters.treeType"
      :options="treeTypeOptions"
      label="트리타입"
      placeholder="검색"
      :width="200"
      @update:model-value="(value) => emit('update-filter', 'treeType', toStringValue(value))"
    />
    <AppInput
      :model-value="filters.treeCode"
      label="트리코드"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'treeCode', $event)"
    />
    <AppInput
      :model-value="filters.treeName"
      label="트리명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'treeName', $event)"
    />
    <AppSelect
      :model-value="filters.isUse"
      :options="isUseOptions"
      label="사용여부"
      :width="200"
      @update:model-value="(value) => emit('update-filter', 'isUse', toStringValue(value))"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppInput, AppSelect } from '@/components/app'
import FilterBar from '@/components/common/filter/FilterBar.vue'
import { useCodeOptions } from '@/composables/useCodeOptions'

export interface TreeFilters {
  treeType: string
  treeCode: string
  treeName: string
  isUse: string
}

defineProps<{
  filters: TreeFilters
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: keyof TreeFilters, value: string]
}>()

const { options: nodeTypeOptions } = useCodeOptions('MAP_NODE_TYPE')

const treeTypeOptions = computed(() => [{ label: '전체', value: '' }, ...nodeTypeOptions.value])

const isUseOptions = [
  { label: '전체', value: '' },
  { label: '사용', value: 'true' },
  { label: '미사용', value: 'false' },
]

function toStringValue(value: string | number | undefined): string {
  return value === undefined ? '' : String(value)
}
</script>
