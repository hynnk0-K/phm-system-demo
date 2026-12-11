<template>
  <div class="alarm-list-page">
    <PageHeaderContent>
      <AlarmListFilter
        :filters="filters"
        :period-type="periodType"
        :period="period"
        @update-filter="updateFilter"
        @update-period-type="periodType = $event"
        @update-period="period = $event"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <AlarmListPanel
      class="alarm-list-page__panel"
      :search-params="searchParams"
      :filter-chips="activeFilterChips"
      @remove-filter="removeFilter"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import { PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'

import AlarmListFilter from './components/AlarmListFilter.vue'
import AlarmListPanel from './components/AlarmListPanel.vue'
import type { AlarmFilterKey, AlarmListSearchParams, AlarmPeriodType } from './types'

const periodType = ref<AlarmPeriodType>('daily')
const period = ref<AppDateRangeValue>(['2026.01.23', '2026.01.23'])

const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<AlarmFilterKey>({
    fields: [
      { key: 'equipmentScope', label: '설비 검색' },
      { key: 'processScope', label: '공정 검색' },
    ],
    onSearch: commitSearchParams,
  })

// 조회 버튼 클릭 시점의 검색 조건을 새 객체로 확정 → 패널이 변화를 감지해 재조회
const searchParams = ref<AlarmListSearchParams>(buildSearchParams())

function buildSearchParams(): AlarmListSearchParams {
  return {
    periodType: periodType.value,
    period: [...period.value] as AppDateRangeValue,
    equipmentScope: appliedFilters.equipmentScope,
    processScope: appliedFilters.processScope,
  }
}

function commitSearchParams(): void {
  searchParams.value = buildSearchParams()
}
</script>

<style scoped lang="scss">
.alarm-list-page {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__panel {
    flex: 1 1 0;
    min-height: 0;
  }
}
</style>
