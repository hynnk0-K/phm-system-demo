<template>
  <FilterBar
    class="equipment-alarm-history-filter"
    resettable
    @reset="emit('reset')"
    @search="emit('search')"
  >
    <MapNodeCascadeSelects
      station-label="호기"
      :filters="filters"
      include-equipment
      include-unit
      hide-unit
      require-parent-selection
      @update-filter="(key, value) => emit('update-filter', key, value)"
      @update-equipment="(value) => emit('update-filter', 'equipmentId', value)"
    />
    <DiagDataTypeCascadeSelects
      :filters="filters"
      @update-filter="(key, value) => emit('update-filter', key, value)"
    />

    <AppSelect
      :model-value="filters.alarmStatus"
      :options="alarmStatusOptions"
      label="알람상태"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'alarmStatus', toFilterValue($event))"
    />
    <AppSelect
      :model-value="filters.confirmStatus"
      :options="confirmStatusOptions"
      label="확인여부"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'confirmStatus', toFilterValue($event))"
    />
    <AppSelect
      :model-value="filters.pmSendStatus"
      :options="pmSendStatusOptions"
      label="PM전송여부"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'pmSendStatus', toFilterValue($event))"
    />
    <div class="equipment-alarm-history-filter__period">
      <Typography
        class="equipment-alarm-history-filter__period-label"
        variant="body-xs-r"
        color="var(--color-neutral-gray-600)"
      >
        기간
      </Typography>
      <AppButtonGroup
        :model-value="filters.periodType"
        :items="periodTypeItems"
        size="sm"
        :width="246"
        @update:model-value="emit('update-filter', 'periodType', String($event))"
      />
      <AppDateRangePicker
        :model-value="[filters.periodStart, filters.periodEnd]"
        :start-label="''"
        type="datetime"
        @update:model-value="handlePeriodRangeChange"
      />
    </div>
  </FilterBar>
</template>

<script setup lang="ts">
import { AppButtonGroup, AppDateRangePicker, AppSelect, Typography } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import {
  DiagDataTypeCascadeSelects,
  FilterBar,
  MapNodeCascadeSelects,
} from '@/components/common/filter'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { toFilterValue } from '@/utils/convert'

import type { EquipmentAlarmHistoryFilterKey } from '../types'

defineProps<{
  filters: Record<EquipmentAlarmHistoryFilterKey, string>
}>()

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: EquipmentAlarmHistoryFilterKey, value: string]
}>()

type FilterOption = { label: string; value: string }

const confirmStatusOptions: FilterOption[] = [
  { label: '확인', value: 'true' },
  { label: '미확인', value: 'false' },
]

const { options: alarmStatusOptions } = useCodeOptions('HEALTH_STATUS')

const { options: pmSendStatusOptions } = useCodeOptions('PM_SENT_TYPE')

// 기간 단위는 고정 선택지
const periodTypeItems: FilterOption[] = [
  { label: '일별', value: '일별' },
  { label: '주별', value: '주별' },
  { label: '월별', value: '월별' },
]

function handlePeriodRangeChange(value: AppDateRangeValue): void {
  emit('update-filter', 'periodStart', value[0] ?? '')
  emit('update-filter', 'periodEnd', value[1] ?? '')
}
</script>

<style scoped lang="scss">
.equipment-alarm-history-filter {
  &__period {
    display: flex;
    align-items: center;
    gap: 16px;
    flex: 0 0 auto;
    min-width: 0;
  }

  &__period-label {
    flex-shrink: 0;
  }
}
</style>
