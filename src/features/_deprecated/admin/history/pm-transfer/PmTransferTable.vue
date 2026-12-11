<template>
  <PageHeaderContent v-if="isActive">
    <PmTransferFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
  </PageHeaderContent>

  <HistoryListPanel
    title="PM전송 목록"
    :items="rows"
    :columns="columns"
    :filter-chips="activeFilterChips"
    @remove-filter="removeFilter"
  />
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

import { PageHeaderContent } from '@/components/common/layout'
import { type AppTableColumn } from '@/components/data-table'
import { useSearchFilter } from '@/composables/useSearchFilter'

import HistoryListPanel from '../HistoryListPanel.vue'
import { historyActiveTabKey } from '../types'
import PmTransferFilter from './PmTransferFilter.vue'
import type { PmTransferFilterKey } from './types'

interface PmTransferRow {
  id: number
  mainLine: string
  subLine: string
  station: string
  equipmentName: string
  equipmentNumber: string
  occurredAt: string
  transferredAt: string
  userName: string
}

const activeTab = inject(historyActiveTabKey)
const isActive = computed(() => activeTab?.value === 'pm-transfer')

const { filters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<PmTransferFilterKey>({
    fields: [
      { key: 'equipmentName', label: '설비명' },
      { key: 'equipmentNumber', label: '설비번호' },
      { key: 'userName', label: '사용자명' },
    ],
  })

const columns: AppTableColumn<PmTransferRow>[] = [
  { accessorKey: 'mainLine', header: '메인라인' },
  { accessorKey: 'subLine', header: '서브라인' },
  { accessorKey: 'station', header: '호기명' },
  { accessorKey: 'equipmentName', header: '설비명' },
  { accessorKey: 'equipmentNumber', header: '설비번호' },
  { accessorKey: 'occurredAt', header: '발생일시' },
  { accessorKey: 'transferredAt', header: '전송일시' },
  { id: 'transferDetail', header: '전송 내역' },
  { accessorKey: 'userName', header: '사용자명' },
]

// TODO: 실제 PM 전송 이력 API 연결 — appliedFilters를 fetcher 쿼리 파라미터로 전달
const rows: PmTransferRow[] = []
</script>
