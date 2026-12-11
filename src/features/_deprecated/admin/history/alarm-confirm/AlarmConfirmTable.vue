<template>
  <HistoryListPanel title="사용자 알림 읽음여부 확인" :items="rows" :columns="columns" />
</template>

<script setup lang="ts">
import { type AppTableColumn } from '@/components/data-table'

import HistoryListPanel from '../HistoryListPanel.vue'

interface AlarmConfirmRow {
  id: number
  employeeId: string
  userName: string
  alarmId: string
  isRead: string
}

const columns: AppTableColumn<AlarmConfirmRow>[] = [
  { accessorKey: 'employeeId', header: '사번' },
  { accessorKey: 'userName', header: '사용자명' },
  { accessorKey: 'alarmId', header: '알람아이디' },
  { accessorKey: 'isRead', header: '읽음여부' },
]

// TODO: 실제 알람 확인 이력 API 연결
const rows: AlarmConfirmRow[] = []
</script>
