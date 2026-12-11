<template>
  <FilterBar
    class="equipment-multi-data-filter"
    resettable
    @reset="emit('reset')"
    @search="emit('search')"
  >
    <MapNodeCascadeSelects
      station-label="호기"
      :filters="filters"
      @update-filter="(key, value) => emit('update-filter', key, value)"
    />
    <DiagDataTypeCascadeSelects
      :filters="filters"
      @update-filter="(key, value) => emit('update-filter', key, value)"
    />
    <AppSelect
      :model-value="selectedAlarmLevels"
      :options="alarmLevelOptions"
      label="알람레벨"
      multiple
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'alarmLevel', toMultiFilterValue($event))"
    />
    <AppDateRangePicker
      :model-value="[filters.periodStart, filters.periodEnd]"
      type="datetime"
      @update:model-value="handlePeriodChange"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppDateRangePicker, AppSelect } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import {
  DiagDataTypeCascadeSelects,
  FilterBar,
  MapNodeCascadeSelects,
} from '@/components/common/filter'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { toFilterValues, toMultiFilterValue } from '@/utils/convert'

import type { MultiDataFilterKey } from './types'

const props = defineProps<{
  filters: Record<MultiDataFilterKey, string>
}>()

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: MultiDataFilterKey, value: string]
}>()

const { options: alarmLevelOptions } = useCodeOptions('HEALTH_STATUS')

const selectedAlarmLevels = computed(() => toFilterValues(props.filters.alarmLevel))

// range 피커 값을 시작/종료 두 필터 키로 전달
function handlePeriodChange(value: AppDateRangeValue): void {
  emit('update-filter', 'periodStart', value[0] ?? '')
  emit('update-filter', 'periodEnd', value[1] ?? '')
}
</script>
