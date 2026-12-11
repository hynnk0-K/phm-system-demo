<template>
  <FilterBar @reset="emit('reset')" @search="emit('search')">
    <AppInput
      :model-value="filters.empNo"
      label="사번"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'empNo', $event)"
    />
    <AppInput
      :model-value="filters.name"
      label="사용자명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'name', $event)"
    />
    <AppSelect
      :model-value="filters.roleCode"
      :options="roleOptions"
      label="역할"
      placeholder="선택"
      :width="200"
      @update:model-value="emit('update-filter', 'roleCode', toFilterValue($event))"
    />
    <AppSelect
      :model-value="toFilterValues(filters.manageShops)"
      :options="shopOptions"
      multiple
      label="메인라인"
      placeholder="선택"
      :width="200"
      @update:model-value="emit('update-filter', 'manageShops', toFilterValue($event))"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppInput, AppSelect } from '@/components/app'
import { FilterBar } from '@/components/common/filter'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { toFilterValue, toFilterValues } from '@/utils/convert'

import type { RoleOption, UserFilters } from '../types'

defineProps<{
  filters: UserFilters
  roleOptions: RoleOption[]
}>()

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: keyof UserFilters, value: string]
}>()

const { options: shopOptions } = useCodeOptions('MANAGE_SHOP')
</script>
