<template>
  <FilterBar
    class="equipment-data-filter"
    resettable
    @reset="emit('reset')"
    @search="emit('search')"
  >
    <MapNodeCascadeSelects
      station-label="호기"
      :filters="filters"
      include-equipment
      include-unit
      :hide-unit="hideUnit"
      require-parent-selection
      field-width="100%"
      equipment-width="100%"
      :multiple="!singleNode"
      @update-filter="(key, value) => emit('update-filter', key, value)"
      @update-equipment="(value) => emit('update-filter', 'equipmentId', value)"
      @update-unit="(value) => emit('update-filter', 'unit', value)"
    />
    <DiagDataTypeCascadeSelects
      :filters="filters"
      :status-param="statusParam"
      :hide-diag-type="hideDiagType"
      disable-data-type
      field-width="100%"
      @update-filter="(key, value) => emit('update-filter', key, value)"
    />
    <AppSelect
      :model-value="selectedAlarmLevels"
      :options="alarmLevelOptions"
      label="알람레벨"
      multiple
      placeholder="검색"
      width="100%"
      @update:model-value="emit('update-filter', 'alarmLevel', toMultiFilterValue($event))"
    />
    <AppDateRangePicker
      :model-value="[filters.periodStart, filters.periodEnd]"
      :type="isVibration ? 'date' : 'datetime'"
      :width="isVibration ? undefined : DATETIME_RANGE_WIDTH"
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

import type { EquipmentDataFilterKey } from './types'

const props = defineProps<{
  filters: Record<EquipmentDataFilterKey, string>
  // 선택 행이 VM(진동)이면 기간을 date 단위로 표시한다.
  isVibration?: boolean
  // 진단타입 노출 범위. 미지정=전체, true=상태 파라미터만, false=상태 파라미터 제외.
  statusParam?: boolean
  // 진단타입 셀렉트 숨김(선택지가 하나뿐인 상태 데이터 조회. 값은 defaults로 고정 유지)
  hideDiagType?: boolean
  // 샵~설비 노드 계층을 전부 단일 선택으로 만든다.
  // (도면 마커 조회 API가 노드 ID를 단수로 받고, 도면은 설비 1개 기준이다)
  singleNode?: boolean
  hideUnit?: boolean
}>()

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: EquipmentDataFilterKey, value: string]
}>()

// 기본 432px은 한 줄 필터에 비해 넓어, 'YYYY.MM.DD HH:mm ~ YYYY.MM.DD HH:mm'이 들어가는 만큼만 쓴다.
const DATETIME_RANGE_WIDTH = 340

const { options: alarmLevelOptions } = useCodeOptions('HEALTH_STATUS')

const selectedAlarmLevels = computed(() => toFilterValues(props.filters.alarmLevel))

// range 피커 값을 시작/종료 두 필터 키로 전달 (filters는 부모 소유 → emit)
function handlePeriodChange(value: AppDateRangeValue): void {
  emit('update-filter', 'periodStart', value[0] ?? '')
  emit('update-filter', 'periodEnd', value[1] ?? '')
}
</script>

<style scoped lang="scss">
// 필터를 한 줄로 둔다. 셀렉트는 남는 너비를 똑같이 나눠 쓰고, 기간 피커와 버튼은 제 너비를 유지한다.
.equipment-data-filter {
  :deep(.filter-bar__fields) {
    flex-wrap: nowrap;
    gap: 12px;
  }

  :deep(.filter-bar__fields > .app-select-field) {
    flex: 1 1 0;
    min-width: 96px;
  }
}
</style>
