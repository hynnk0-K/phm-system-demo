<template>
  <div class="system-connection-page">
    <PageHeaderContent>
      <SystemConnectionFilter
        :filters="filters"
        @update-filter="updateFilter"
        @search="handleSearch"
        @reset="handleReset"
      />
    </PageHeaderContent>

    <SystemConnectionTable :applied-filters="appliedFilters" />
  </div>
</template>

<script setup lang="ts">
import { PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'

import SystemConnectionFilter from './components/SystemConnectionFilter.vue'
import SystemConnectionTable from './components/SystemConnectionTable.vue'
import type { SystemConnectionFilterKey } from './types'

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<SystemConnectionFilterKey>({
    fields: [
      { key: 'systemName', label: '시스템명' },
      { key: 'systemId', label: '시스템ID' },
      { key: 'systemType', label: '시스템분류' },
    ],
  })
</script>

<style scoped lang="scss">
.system-connection-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}
</style>
