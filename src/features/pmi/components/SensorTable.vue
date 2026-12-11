<template>
  <DataTable
    class="sensor-table"
    :columns="sensorTableColumns"
    :data="alarms"
    :total="alarms.length"
    :page="1"
    :page-size="alarms.length"
    fit-width
    resizable-columns
    hide-footer
  >
    <template #cell-status="{ row }">
      <AppChip :variant="row.original.status" :label="row.original.statusLabel" />
    </template>
    <template #cell-actions="{ row }">
      <!-- 파란 체크는 이미 확인된 것처럼 보여서, 평소엔 회색 원형 체크 → 마우스를 올리면 파란색으로 바꾼다. -->
      <AppButton
        class="sensor-table__confirm"
        variant="ghost"
        icon
        :width="28"
        aria-label="알람 확인 처리"
        title="알람 확인 처리"
        @click="onConfirm(row.original)"
      >
        <Icon name="task_alt" :size="20" color="currentColor" />
      </AppButton>
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { confirmAlarm } from '@/apis/alarms/alarmsApi'
import { AppButton, AppChip, Icon } from '@/components/app'
import { DataTable, type DataTableColumn } from '@/components/data-table'
import { callApi } from '@/utils/api/callApi'
import { feedback } from '@/utils/feedback'

import type { PmiAlarmRow } from '../types'

defineProps<{ alarms: PmiAlarmRow[] }>()

const emit = defineEmits<{
  'confirm-alarm': [alarmId: number]
}>()

const sensorTableColumns: DataTableColumn<PmiAlarmRow>[] = [
  { accessorKey: 'name', header: '센서명' },
  { accessorKey: 'diagnosisType', header: '진단타입' },
  { accessorKey: 'status', header: '상태' },
  { id: 'actions', header: '확인', width: 60 },
]

async function onConfirm(row: PmiAlarmRow): Promise<void> {
  const confirmed = await feedback.confirm({
    title: '컨펌 확인',
    message: '해당 알람을 컨펌하시겠습니까?',
  })
  if (!confirmed) return

  const result = await callApi(() => confirmAlarm(row.id).then(() => true), {
    successToast: { text: '알람을 확인 처리했습니다.' },
  })
  if (!result) return

  emit('confirm-alarm', row.id)
}
</script>

<style scoped lang="scss">
// 행 수만큼만 높이를 차지하고, 150px를 넘으면 표 안에서 스크롤한다.
.sensor-table {
  width: 100%;
  max-height: 150px;

  // AppButton(ghost)의 색 변수로 평소 회색 → 마우스를 올리면 파란색을 지정한다.
  .sensor-table__confirm {
    --app-button-ghost-text-default: var(--color-neutral-gray-400);
    --app-button-ghost-text-interaction: var(--color-primary-500);
  }
}
</style>
