<template>
  <div class="equipment-data-page">
    <PageHeaderContent>
      <EquipmentDataFilter
        :filters="filters"
        :is-vibration="isVibration"
        :status-param="false"
        hide-unit
        @update-filter="updateFilter"
        @reset="handleReset"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="equipment-data-page__content" padding="16px">
      <ListPanel
        class="equipment-data-page__list"
        :applied-filters="appliedFilters"
        :selected-row-id="selectedRow?.id"
        :auto-select-sensor-id="autoSelectSensorId"
        @select="selectedRow = $event"
      />

      <DetailSection
        default-chart-title="예지보전 데이터"
        :selection="selectedRow"
        :period-start="filters.periodStart"
        :period-end="filters.periodEnd"
      />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'

import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { VIBRATION_DIAG_TYPE } from '@/constants/diagType'
import { recentMinutesRange } from '@/utils/date'

import { EQUIPMENT_DATA_FILTER_CASCADE, EQUIPMENT_DATA_FILTER_FIELDS } from './constants'
import DetailSection from './detail/DetailSection.vue'
import EquipmentDataFilter from './EquipmentDataFilter.vue'
import ListPanel from './overview/ListPanel.vue'
import type { EquipmentDataFilterKey, EquipmentDataRow } from './types'

// alarm-history 등에서 sensorId로 넘어오면 목록 로드 후 해당 행을 자동 선택
const route = useRoute()
const autoSelectSensorId =
  typeof route.query.sensorId === 'string' ? Number(route.query.sensorId) || undefined : undefined

const [periodStart, periodEnd] = recentMinutesRange(10)

const selectedRow = ref<EquipmentDataRow>()

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<EquipmentDataFilterKey>({
    fields: EQUIPMENT_DATA_FILTER_FIELDS.filter(({ key }) => key !== 'unit'),
    cascade: EQUIPMENT_DATA_FILTER_CASCADE.map((chain) => chain.filter((key) => key !== 'unit')),
    defaults: { periodStart, periodEnd },
    consumeQuery: true,
    onSearch: () => {
      selectedRow.value = undefined
    },
  })

// 선택 행이 VM(진동)이면 기간 필터가 date 단위로 바뀐다.
const isVibration = computed(() => selectedRow.value?.diagTypeCode === VIBRATION_DIAG_TYPE)
</script>

<style scoped lang="scss">
.equipment-data-page {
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
    gap: 16px;
  }

  // 목록은 고정 높이(약 5행 + 페이지네이션)로 줄이고, 남는 높이는 측정 정보·데이터 차트에 준다.
  &__list {
    flex: 0 0 300px;
    min-height: 0;
  }
}
</style>
