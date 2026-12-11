<template>
  <div class="sensor-bulk-page">
    <PageHeaderContent>
      <SensorBulkFilter
        :filters="filters"
        @update-filter="updateFilter"
        @search="handleSearch"
        @reset="handleReset"
      />
    </PageHeaderContent>

    <SensorBulkTable class="sensor-bulk-page__table" :applied-filters="appliedFilters" />
  </div>
</template>

<script setup lang="ts">
import { PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'

import SensorBulkFilter, { type SensorBulkFilters } from './components/SensorBulkFilter.vue'
import SensorBulkTable from './components/SensorBulkTable.vue'

type SensorBulkFilterKey = keyof SensorBulkFilters

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<SensorBulkFilterKey>({
    fields: [
      { key: 'mainLine', label: '메인라인' },
      { key: 'subLine', label: '설비' },
      { key: 'diagTypeCode', label: '진단타입' },
      { key: 'unitId', label: '유닛' },
      { key: 'nameKo', label: '태그명' },
    ],
    cascade: ['mainLine', 'subLine', 'unitId'],
  })
</script>

<style scoped lang="scss">
.sensor-bulk-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;

  &__table {
    flex: 1 1 auto;
    min-height: 0;
  }
}
</style>
