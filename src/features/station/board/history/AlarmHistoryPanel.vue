<template>
  <ContentSection title="알람 이력" class="alarm-history-panel">
    <template #header-left>
      <FilterChips :chips="filterChips" @remove="handleRemoveFilter" />
    </template>

    <template #header-right>
      <AppButton size="sm">엑셀 다운로드</AppButton>
    </template>

    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      :error="error"
    >
      <template #cell-status="{ row }">
        <AppChip :variant="row.original.status" :label="getStatusLabel(row.original.status)" />
      </template>

      <template #cell-alarmConfirmed>
        <AppButton size="sm" tone="secondary"> 확인 </AppButton>
      </template>

      <template #cell-pmSent="{ row }">
        <AppButton size="sm" :disabled="!row.original.pmSent" @click="openPmTransferModal">
          전송
        </AppButton>
      </template>
    </AppTable>

    <PmTransferModal v-model="pmTransferModalOpen" />
  </ContentSection>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { AppButton, AppChip } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import { FilterChips } from '@/components/common/filter'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import type { SearchFilterChip } from '@/composables/useSearchFilter'

import PmTransferModal from './PmTransferModal.vue'

type AlarmStatus = 'alert' | 'warning'

interface AlarmRow {
  id: number
  occurredAt: string
  processCode: string
  mainLine: string
  subLine: string
  equipmentName: string
  equipmentNumber: string
  item: string
  baseValue: string
  stateValue: string
  status: AlarmStatus
  alarmConfirmed: boolean
  pmSent: boolean
}

defineProps<{
  period: AppDateRangeValue
}>()

const pmTransferModalOpen = ref(false)

// TODO: 실제 필터 시스템과 연결 (현재는 표시용 single chip)
const filterChips = ref<SearchFilterChip[]>([{ key: 'frequency', label: '일별' }])

function handleRemoveFilter(key: string): void {
  filterChips.value = filterChips.value.filter((chip) => chip.key !== key)
}

const columns: AppTableColumn<AlarmRow>[] = [
  { accessorKey: 'occurredAt', header: '발생일시', width: 134 },
  { accessorKey: 'processCode', header: '프로세스 코드', width: 108 },
  { accessorKey: 'mainLine', header: '메인라인', width: 108 },
  { accessorKey: 'subLine', header: '설비', width: 108 },
  { accessorKey: 'equipmentName', header: '설비명' },
  { accessorKey: 'equipmentNumber', header: '설비번호', width: 108 },
  { accessorKey: 'item', header: '항목', width: 108 },
  { accessorKey: 'baseValue', header: '기준값', width: 108 },
  { accessorKey: 'stateValue', header: '상태값', width: 100 },
  { accessorKey: 'status', header: '구분', width: 88 },
  { accessorKey: 'alarmConfirmed', header: '알람 확인', width: 80 },
  { accessorKey: 'pmSent', header: 'PM 전송', width: 80 },
]

const statusLabelByValue: Record<AlarmStatus, string> = {
  alert: 'Alert',
  warning: 'Warning',
}

function getStatusLabel(status: AlarmStatus): string {
  return statusLabelByValue[status]
}

const mockRows: AlarmRow[] = [
  {
    id: 1,
    occurredAt: '2026.01.14 15:50',
    processCode: 'AS',
    mainLine: '도장',
    subLine: '임시',
    equipmentName: '임시',
    equipmentNumber: '임시',
    item: '임시',
    baseValue: '임시',
    stateValue: '12.5',
    status: 'alert',
    alarmConfirmed: false,
    pmSent: false,
  },
  {
    id: 2,
    occurredAt: '2026.01.14 14:40',
    processCode: 'AS',
    mainLine: '도장',
    subLine: '임시',
    equipmentName: '임시',
    equipmentNumber: '임시',
    item: '임시',
    baseValue: '임시',
    stateValue: '8.3',
    status: 'warning',
    alarmConfirmed: false,
    pmSent: true,
  },
  {
    id: 3,
    occurredAt: '2026.01.14 15:30',
    processCode: 'BD',
    mainLine: '의장',
    subLine: '임시',
    equipmentName: '임시',
    equipmentNumber: '임시',
    item: '임시',
    baseValue: '임시',
    stateValue: '15.1',
    status: 'warning',
    alarmConfirmed: false,
    pmSent: true,
  },
]

// TODO: 실제 알람 이력 API 연결. period 필터 활용 예정.
const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<AlarmRow>(mockRows)

defineExpose({ refresh })

function openPmTransferModal(): void {
  pmTransferModalOpen.value = true
}
</script>

<style scoped lang="scss">
.alarm-history-panel {
  flex: 0 0 418px;
}
</style>
