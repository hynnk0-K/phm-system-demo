<template>
  <HistoryListPanel title="시스템에서 발생중인 알림 이력 확인" :items="rows" :columns="columns" />
</template>

<script setup lang="ts">
import { type AppTableColumn } from '@/components/data-table'

import HistoryListPanel from '../HistoryListPanel.vue'

interface AlarmRow {
  id: number
  shopNodeId: string
  alarmLevel: string
  diagType: string
  equipmentDiagId: string
  equipmentId: string
  sensorId: string
  sensorName: string
  sensorValue: string
  alarmMessage: string
  threshold: string
  occurredAt: string
}

const columns: AppTableColumn<AlarmRow>[] = [
  { accessorKey: 'shopNodeId', header: '샵 노드아이디' },
  { accessorKey: 'alarmLevel', header: '알람레벨' },
  { accessorKey: 'diagType', header: '진단타입' },
  { accessorKey: 'equipmentDiagId', header: '설비진단아이디' },
  { accessorKey: 'equipmentId', header: '설비아이디' },
  { accessorKey: 'sensorId', header: '센서아이디' },
  { accessorKey: 'sensorName', header: '센서이름' },
  { accessorKey: 'sensorValue', header: '센서값' },
  { accessorKey: 'alarmMessage', header: '알람메시지' },
  { accessorKey: 'threshold', header: '임계값' },
  { accessorKey: 'occurredAt', header: '알람 발생 시각' },
]

// TODO: 실제 알람 이력 API 연결
const rows: AlarmRow[] = []
</script>
