<template>
  <FilterBar
    class="equipment-order-history-filter"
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
      :model-value="filters.stepHistory"
      :options="stepHistoryOptions"
      label="단계내역"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'stepHistory', toFilterValue($event))"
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
      :model-value="filters.notificationType"
      :options="notificationTypeOptions"
      label="통지유형"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'notificationType', toFilterValue($event))"
    />
    <AppSelect
      :model-value="filters.notificationCategory"
      :options="notificationCategoryOptions"
      label="통지범주"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'notificationCategory', toFilterValue($event))"
    />

    <AppDateRangePicker
      :model-value="[filters.notificationDateStart, filters.notificationDateEnd]"
      start-label="통지일"
      type="datetime"
      @update:model-value="handleDateRangeChange"
    />
    <AppSelect
      :model-value="filters.notificationStatus"
      :options="notificationStatusOptions"
      label="노티상태"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'notificationStatus', toFilterValue($event))"
    />
    <AppSelect
      :model-value="filters.orderStatus"
      :options="orderStatusOptions"
      label="오더상태"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'orderStatus', toFilterValue($event))"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { AppDateRangePicker, AppSelect } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import {
  DiagDataTypeCascadeSelects,
  FilterBar,
  MapNodeCascadeSelects,
} from '@/components/common/filter'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { toFilterValue } from '@/utils/convert'

import type { EquipmentOrderHistoryFilterKey } from '../types'

defineProps<{
  filters: Record<EquipmentOrderHistoryFilterKey, string>
}>()

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: EquipmentOrderHistoryFilterKey, value: string]
}>()

const { options: stepHistoryOptions } = useCodeOptions('NOTIFICATION_PRIORITY')
const { options: alarmStatusOptions } = useCodeOptions('HEALTH_STATUS')
const { options: notificationTypeOptions } = useCodeOptions('PM_NOTI_TYPE')
const { options: notificationCategoryOptions } = useCodeOptions('NOTIFICATION_CATEGORY')
const { options: notificationStatusOptions } = useCodeOptions('PM_PHASE')
const { options: orderStatusOptions } = useCodeOptions('PM_ORDER_TYPE')

function handleDateRangeChange(value: AppDateRangeValue): void {
  emit('update-filter', 'notificationDateStart', value[0] ?? '')
  emit('update-filter', 'notificationDateEnd', value[1] ?? '')
}
</script>
