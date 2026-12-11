<template>
  <div class="plc-backup-monitoring-page">
    <PageHeaderContent>
      <PlcBackupFilter
        :filters="filters"
        @update-filter="updateFilter"
        @reset="handleReset"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="plc-backup-monitoring-page__content" padding="16px">
      <PlcBackupTable :node-id="nodeId" :applied-filters="appliedFilters" />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { useRouteNodeId } from '@/composables/useRouteNodeId'
import { useSearchFilter } from '@/composables/useSearchFilter'

import PlcBackupFilter from './components/PlcBackupFilter.vue'
import PlcBackupTable from './components/PlcBackupTable.vue'
import type { PlcBackupFilterKey } from './types'

// 사이드바에서 선택한 라인 노드(전극/조립/활성화 등) — /plc-monitoring/:nodeCode(메인라인 code)
const nodeId = useRouteNodeId('MAINLINE')

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<PlcBackupFilterKey>({
    fields: [
      { key: 'plcId', label: 'PLC ID' },
      { key: 'location', label: '위치' },
      { key: 'equipment', label: '장비' },
    ],
  })
</script>

<style scoped lang="scss">
.plc-backup-monitoring-page {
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
