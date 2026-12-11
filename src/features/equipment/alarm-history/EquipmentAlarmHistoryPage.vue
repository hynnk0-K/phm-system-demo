<template>
  <div class="equipment-alarm-history-page">
    <PageHeaderContent>
      <EquipmentAlarmHistoryFilter
        :filters="filters"
        @update-filter="handleUpdateFilter"
        @reset="handleReset"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="equipment-alarm-history-page__content" padding="16px">
      <EquipmentAlarmHistoryListPanel :applied-filters="appliedFilters" />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'

import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { DATE_TIME_SECONDS_FORMAT } from '@/utils/date'

import EquipmentAlarmHistoryFilter from './components/EquipmentAlarmHistoryFilter.vue'
import EquipmentAlarmHistoryListPanel from './components/EquipmentAlarmHistoryListPanel.vue'
import type { EquipmentAlarmHistoryFilterKey } from './types'

const PERIOD_UNIT: Record<string, dayjs.ManipulateType> = {
  일별: 'day',
  주별: 'week',
  월별: 'month',
}

function periodRange(periodType: string): [string, string] {
  const now = dayjs()
  const unit = PERIOD_UNIT[periodType] ?? 'day'
  return [
    now.subtract(1, unit).format(DATE_TIME_SECONDS_FORMAT),
    now.format(DATE_TIME_SECONDS_FORMAT),
  ]
}

// 알람 이력 내역 관련 query
const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<EquipmentAlarmHistoryFilterKey>({
    fields: [
      { key: 'shop', label: '샵' },
      { key: 'mainLine', label: '메인라인' },
      { key: 'subLine', label: '설비' },
      { key: 'station', label: '호기' },
      { key: 'unit', label: '유닛' },
      { key: 'equipmentId', label: '설비명' },
      { key: 'diagnosisType', label: '진단타입' },
      { key: 'dataType', label: '데이터타입' },
      { key: 'alarmStatus', label: '알람상태' },
      { key: 'confirmStatus', label: '확인여부' },
      { key: 'pmSendStatus', label: 'PM전송여부' },
      { key: 'periodType', label: '기간 단위' },
      { key: 'periodStart', label: '기간 시작' },
      { key: 'periodEnd', label: '기간 종료' },
    ],
    cascade: [
      ['shop', 'mainLine', 'subLine', 'station', 'unit', 'equipmentId'],
      ['diagnosisType', 'dataType'],
    ],
    defaults: { periodType: '일별' },
    consumeQuery: true,
  })

// 기간 단위 버튼을 누르면 시작~종료를 최근 프리셋으로 자동 입력한다.
function handleUpdateFilter(key: EquipmentAlarmHistoryFilterKey, value: string): void {
  updateFilter(key, value)
  if (key !== 'periodType') return

  const [start, end] = periodRange(value)
  updateFilter('periodStart', start)
  updateFilter('periodEnd', end)
}
</script>

<style scoped lang="scss">
.equipment-alarm-history-page {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__content {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
}
</style>
