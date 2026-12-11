<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.empNo"
      label="사번"
      placeholder="검색"
      :width="160"
      @update:model-value="emit('update-filter', 'empNo', $event)"
    />
    <AppSelect
      :model-value="filters.loginType"
      label="인증 유형"
      placeholder="선택"
      clearable
      :width="140"
      :options="loginTypeOptions"
      @update:model-value="emit('update-filter', 'loginType', toFilterValue($event))"
    />
    <AppSelect
      :model-value="filters.result"
      label="결과"
      placeholder="선택"
      clearable
      :width="140"
      :options="resultOptions"
      @update:model-value="emit('update-filter', 'result', toFilterValue($event))"
    />
    <AppDateRangePicker
      :model-value="[filters.startAt, filters.endAt]"
      start-label="기록 기간"
      @update:model-value="onPeriodChange"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppDateRangePicker, AppInput, AppSelect } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import { FilterBar } from '@/components/common/filter'

import type { AccessFilterKey, AccessFilters } from './types'

defineProps<{
  filters: AccessFilters
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: AccessFilterKey, value: string]
}>()

const loginTypeOptions = [
  { label: 'LOCAL', value: 'LOCAL' },
  { label: 'SSO', value: 'SSO' },
]

const resultOptions = [
  { label: '성공', value: 'SUCCESS' },
  { label: '실패', value: 'FAILED' },
  { label: '로그아웃', value: 'LOGOUT' },
]

function toFilterValue(value: string | number | undefined): string {
  return value === undefined ? '' : String(value)
}

function onPeriodChange(value: AppDateRangeValue): void {
  emit('update-filter', 'startAt', value[0] ?? '')
  emit('update-filter', 'endAt', value[1] ?? '')
}
</script>
