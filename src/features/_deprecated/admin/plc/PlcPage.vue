<template>
  <div class="plc-page">
    <PageHeaderContent>
      <PlcFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
    </PageHeaderContent>

    <PlcTable
      :applied-filters="appliedFilters"
      :filter-chips="activeFilterChips"
      @remove-filter="removeFilter"
    />
  </div>
</template>

<script setup lang="ts">
import { PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'

import PlcFilter from './components/PlcFilter.vue'
import PlcTable from './components/PlcTable.vue'
import type { PlcFilterKey } from './types'

const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<PlcFilterKey>({
    fields: [
      { key: 'plcId', label: 'PLC ID' },
      { key: 'assetId', label: 'Asset ID/명' },
      { key: 'systemId', label: 'System ID/명' },
    ],
  })
</script>

<style scoped lang="scss">
.plc-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}
</style>
