<template>
  <ContentSection title="설비 상세정보" class="equipment-history-panel">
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
        <AppButton size="sm" :disabled="!row.original.pmSent"> 전송 </AppButton>
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { AppButton, AppChip } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'

type EquipmentStatus = 'alert' | 'warning'

interface EquipmentRow {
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
  status: EquipmentStatus
  alarmConfirmed: boolean
  pmSent: boolean
}

defineProps<{
  period: AppDateRangeValue
}>()

const columns: AppTableColumn<EquipmentRow>[] = [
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

const statusLabelByValue: Record<EquipmentStatus, string> = {
  alert: 'Alert',
  warning: 'Warning',
}

function getStatusLabel(status: EquipmentStatus): string {
  return statusLabelByValue[status]
}

const mockRows: EquipmentRow[] = [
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

// TODO: 실제 설비 상세정보 API 연결
const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<EquipmentRow>(mockRows)

defineExpose({ refresh })
</script>

<style scoped lang="scss">
.equipment-history-panel {
  flex: 0 0 418px;
}
</style>
