<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.empNo"
      label="대상자 사번"
      placeholder="검색"
      :width="160"
      @update:model-value="emit('update-filter', 'empNo', $event)"
    />
    <AppSelect
      :model-value="filters.actionType"
      label="행위 유형"
      placeholder="선택"
      clearable
      :width="180"
      :options="actionTypeOptions"
      @update:model-value="emit('update-filter', 'actionType', toFilterValue($event))"
    />
    <AppInput
      :model-value="filters.actorId"
      label="행위자 사번"
      placeholder="검색"
      :width="160"
      @update:model-value="emit('update-filter', 'actorId', $event)"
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

import type { UserAuditFilterKey, UserAuditFilters } from './types'

defineProps<{
  filters: UserAuditFilters
}>()

const emit = defineEmits<{
  search: []
  'update-filter': [key: UserAuditFilterKey, value: string]
}>()

// TODO: 백엔드 공통코드 정의되면 useCodeOptions로 교체
const actionTypeOptions = [
  { label: '권한 변경', value: 'ROLE_CHANGE' },
  { label: '비밀번호 변경', value: 'PASSWORD_CHANGE' },
]

function toFilterValue(value: string | number | undefined): string {
  return value === undefined ? '' : String(value)
}

function onPeriodChange(value: AppDateRangeValue): void {
  emit('update-filter', 'startAt', value[0] ?? '')
  emit('update-filter', 'endAt', value[1] ?? '')
}
</script>
