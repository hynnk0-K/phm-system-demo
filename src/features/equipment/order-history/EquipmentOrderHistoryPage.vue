<template>
  <div class="equipment-order-history-page">
    <PageHeaderContent>
      <EquipmentOrderHistoryFilter
        :filters="filters"
        @update-filter="updateFilter"
        @reset="handleReset"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="equipment-order-history-page__content" padding="16px">
      <EquipmentOrderHistoryListPanel :applied-filters="appliedFilters" />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { recentMinutesRange } from '@/utils/date'

import EquipmentOrderHistoryFilter from './components/EquipmentOrderHistoryFilter.vue'
import EquipmentOrderHistoryListPanel from './components/EquipmentOrderHistoryListPanel.vue'
import type { EquipmentOrderHistoryFilterKey } from './types'

const [notificationDateStart, notificationDateEnd] = recentMinutesRange(24 * 60)

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<EquipmentOrderHistoryFilterKey>({
    fields: [
      { key: 'shop', label: '샵' },
      { key: 'mainLine', label: '메인라인' },
      { key: 'subLine', label: '설비' },
      { key: 'station', label: '호기' },
      { key: 'equipmentId', label: '설비명' },
      { key: 'diagnosisType', label: '진단타입' },
      { key: 'dataType', label: '데이터타입' },
      { key: 'stepHistory', label: '단계내역' },
      { key: 'alarmStatus', label: '알람상태' },
      { key: 'notificationType', label: '통지유형' },
      { key: 'notificationCategory', label: '통지범주' },
      { key: 'notificationDateStart', label: '통지일 시작' },
      { key: 'notificationDateEnd', label: '통지일 종료' },
      { key: 'notificationStatus', label: '노티상태' },
      { key: 'orderStatus', label: '오더상태' },
    ],
    cascade: [
      ['shop', 'mainLine', 'subLine', 'station', 'equipmentId'],
      ['diagnosisType', 'dataType'],
    ],
    defaults: { notificationDateStart, notificationDateEnd },
  })
</script>

<style scoped lang="scss">
.equipment-order-history-page {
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
