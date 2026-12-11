<template>
  <PageHeaderContent v-if="isActive">
    <UserAuditFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
  </PageHeaderContent>

  <HistoryListPanel
    title="사용자 권한 감사(변경)이력"
    :columns="columns"
    :fetcher="fetchRows"
    :filter-chips="activeFilterChips"
    @remove-filter="removeFilter"
  />
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

import { type AuditLogResponse, getAuditLogList } from '@/apis/auditLogs/auditLogApi'
import { PageHeaderContent } from '@/components/common/layout'
import { type AppTableColumn } from '@/components/data-table'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds, toIsoDateTime } from '@/utils/date'

import HistoryListPanel from '../HistoryListPanel.vue'
import { historyActiveTabKey } from '../types'
import type { UserAuditFilterKey } from './types'
import UserAuditFilter from './UserAuditFilter.vue'

interface UserAuditRow {
  id: number
  targetEmployeeId: string
  previousValue: string
  changedValue: string
  performerId: string
  changedAt: string
  ipAddress: string
}

const activeTab = inject(historyActiveTabKey)
const isActive = computed(() => activeTab?.value === 'user-audit')

const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<UserAuditFilterKey>({
    fields: [
      { key: 'empNo', label: '대상자 사번' },
      { key: 'actionType', label: '행위 유형' },
      { key: 'actorId', label: '행위자 사번' },
      { key: 'startAt', label: '기록 시작' },
      { key: 'endAt', label: '기록 종료' },
    ],
  })

const columns: AppTableColumn<UserAuditRow>[] = [
  { accessorKey: 'targetEmployeeId', header: '대상 사번' },
  { accessorKey: 'previousValue', header: '이전값' },
  { accessorKey: 'changedValue', header: '변경값' },
  { accessorKey: 'performerId', header: '수행자' },
  { accessorKey: 'changedAt', header: '변경시각' },
  { accessorKey: 'ipAddress', header: '아이피' },
]

function mapResponseToRow(item: AuditLogResponse): UserAuditRow {
  return {
    id: item.id ?? 0,
    targetEmployeeId: item.empNo ?? '',
    previousValue: item.oldValue ?? '',
    changedValue: item.newValue ?? '',
    performerId: item.actorId ?? '',
    changedAt: formatDateTimeWithSeconds(item.createdAt),
    ipAddress: item.ipAddress ?? '',
  }
}

async function fetchRows({
  page,
  pageSize,
}: {
  page: number
  pageSize: number
}): Promise<{ data: UserAuditRow[]; total: number } | undefined> {
  const result = await callApi(
    () =>
      getAuditLogList({
        page: page - 1,
        size: pageSize,
        empNo: appliedFilters.empNo || undefined,
        actionType: appliedFilters.actionType || undefined,
        actorId: appliedFilters.actorId || undefined,
        startAt: toIsoDateTime(appliedFilters.startAt),
        endAt: toIsoDateTime(appliedFilters.endAt),
      }),
    { errorToast: { text: '사용자 감사 이력을 불러오지 못했습니다.' } },
  )
  if (!result) return
  return { data: result.data.map(mapResponseToRow), total: result.total }
}
</script>
