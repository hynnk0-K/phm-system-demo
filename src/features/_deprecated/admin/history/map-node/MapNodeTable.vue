<template>
  <PageHeaderContent v-if="isActive">
    <MapNodeHistoryFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
  </PageHeaderContent>

  <HistoryListPanel
    title="맵 노드 변경이력"
    :columns="columns"
    :fetcher="fetchRows"
    :filter-chips="activeFilterChips"
    @remove-filter="removeFilter"
  />
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

import {
  getMapNodeHistoryList,
  type MapNodeHistoryResponse,
} from '@/apis/mapNodes/mapNodeHistoryApi'
import { PageHeaderContent } from '@/components/common/layout'
import { type AppTableColumn } from '@/components/data-table'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'
import { formatDateTime, toIsoDateTime } from '@/utils/date'

import HistoryListPanel from '../HistoryListPanel.vue'
import { historyActiveTabKey } from '../types'
import MapNodeHistoryFilter from './MapNodeHistoryFilter.vue'
import type { MapNodeHistoryFilterKey } from './types'

interface MapNodeRow {
  id: number
  historyType: string
  nodeId: string
  code: string
  nodeName: string
  modifierId: string
  modifierName: string
  modifiedAt: string
}

const activeTab = inject(historyActiveTabKey)
const isActive = computed(() => activeTab?.value === 'map-node')

const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<MapNodeHistoryFilterKey>({
    fields: [
      { key: 'nodeId', label: '노드아이디' },
      { key: 'historyType', label: '이력타입' },
      { key: 'changedFrom', label: '변경 시작' },
      { key: 'changedTo', label: '변경 종료' },
    ],
  })

const columns: AppTableColumn<MapNodeRow>[] = [
  { accessorKey: 'historyType', header: '이력타입' },
  { accessorKey: 'nodeId', header: '노드아이디' },
  { accessorKey: 'code', header: '코드' },
  { accessorKey: 'nodeName', header: '노드명' },
  { accessorKey: 'modifierId', header: '수정자' },
  { accessorKey: 'modifierName', header: '수정자명' },
  { accessorKey: 'modifiedAt', header: '수정일' },
]

function mapResponseToRow(item: MapNodeHistoryResponse): MapNodeRow {
  return {
    id: item.id,
    historyType: item.historyType,
    nodeId: String(item.nodeId),
    code: item.code ?? '',
    nodeName: item.name ?? '',
    modifierId: item.changedBy ?? '',
    modifierName: item.changedByName ?? '',
    modifiedAt: formatDateTime(item.changedAt),
  }
}

async function fetchRows({
  page,
  pageSize,
}: {
  page: number
  pageSize: number
}): Promise<{ data: MapNodeRow[]; total: number } | undefined> {
  const nodeIdNum = Number(appliedFilters.nodeId)
  const result = await callApi(
    () =>
      getMapNodeHistoryList({
        page: page - 1,
        size: pageSize,
        nodeId: appliedFilters.nodeId && !Number.isNaN(nodeIdNum) ? nodeIdNum : undefined,
        historyType: appliedFilters.historyType || undefined,
        changedFrom: toIsoDateTime(appliedFilters.changedFrom),
        changedTo: toIsoDateTime(appliedFilters.changedTo),
      }),
    { errorToast: { text: '맵 노드 이력을 불러오지 못했습니다.' } },
  )
  if (!result) return
  return { data: result.data.map(mapResponseToRow), total: result.total }
}
</script>
