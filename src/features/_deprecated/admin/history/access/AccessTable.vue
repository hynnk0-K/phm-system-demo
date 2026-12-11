<template>
  <PageHeaderContent v-if="isActive">
    <AccessFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
  </PageHeaderContent>

  <HistoryListPanel
    title="로그인 이력"
    :columns="columns"
    :fetcher="fetchRows"
    :filter-chips="activeFilterChips"
    @remove-filter="removeFilter"
  />
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

import {
  getLoginHistoryList,
  type LoginHistoryResponse,
} from '@/apis/loginHistories/loginHistoryApi'
import { PageHeaderContent } from '@/components/common/layout'
import { type AppTableColumn } from '@/components/data-table'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds, toIsoDateTime } from '@/utils/date'

import HistoryListPanel from '../HistoryListPanel.vue'
import { historyActiveTabKey } from '../types'
import AccessFilter from './AccessFilter.vue'
import type { AccessFilterKey } from './types'

interface AccessRow {
  id: number
  employeeId: string
  ipAddress: string
  browser: string
  accessedAt: string
  hostname: string
  os: string
  loginSuccess: string
}

const activeTab = inject(historyActiveTabKey)
const isActive = computed(() => activeTab?.value === 'access')

const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<AccessFilterKey>({
    fields: [
      { key: 'empNo', label: '사번' },
      { key: 'loginType', label: '인증 유형' },
      { key: 'result', label: '결과' },
      { key: 'startAt', label: '기록 시작' },
      { key: 'endAt', label: '기록 종료' },
    ],
  })

const columns: AppTableColumn<AccessRow>[] = [
  { accessorKey: 'employeeId', header: '사번' },
  { accessorKey: 'ipAddress', header: '접속아이피' },
  { accessorKey: 'browser', header: '접속 브라우저' },
  { accessorKey: 'accessedAt', header: '접속 시각' },
  { accessorKey: 'hostname', header: 'hostname' },
  { accessorKey: 'os', header: 'os' },
  { accessorKey: 'loginSuccess', header: '로그인 성공여부' },
]

const loginResultLabel: Record<string, string> = {
  SUCCESS: '성공',
  FAILED: '실패',
  LOGOUT: '로그아웃',
}

function mapResponseToRow(item: LoginHistoryResponse): AccessRow {
  return {
    id: item.id ?? 0,
    employeeId: item.empNo ?? '',
    ipAddress: item.ipAddress ?? '',
    // TODO: 백엔드 LoginHistoryResponse에 browser/hostname/os 필드 추가되면 매핑
    browser: '',
    accessedAt: formatDateTimeWithSeconds(item.createdAt),
    hostname: '',
    os: '',
    loginSuccess: item.result ? (loginResultLabel[item.result] ?? item.result) : '',
  }
}

async function fetchRows({
  page,
  pageSize,
}: {
  page: number
  pageSize: number
}): Promise<{ data: AccessRow[]; total: number } | undefined> {
  const result = await callApi(
    () =>
      getLoginHistoryList({
        page: page - 1,
        size: pageSize,
        empNo: appliedFilters.empNo || undefined,
        loginType: appliedFilters.loginType || undefined,
        result: appliedFilters.result || undefined,
        startAt: toIsoDateTime(appliedFilters.startAt),
        endAt: toIsoDateTime(appliedFilters.endAt),
      }),
    { errorToast: { text: '로그인 이력을 불러오지 못했습니다.' } },
  )
  if (!result) return
  return { data: result.data.map(mapResponseToRow), total: result.total }
}
</script>
