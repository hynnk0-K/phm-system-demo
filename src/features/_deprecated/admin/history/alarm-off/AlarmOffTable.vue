<template>
  <HistoryListPanel title="설비의 센서 알림" :items="rows" :columns="columns" />
</template>

<script setup lang="ts">
import { type AppTableColumn } from '@/components/data-table'

import HistoryListPanel from '../HistoryListPanel.vue'

interface AlarmOffRow {
  id: number
  historyType: string
  mainLine: string
  subLine: string
  station: string
  equipmentName: string
  sensorName: string
  alarmEnabled: string
  modifierId: string
  modifierName: string
  modifiedAt: string
}

const columns: AppTableColumn<AlarmOffRow>[] = [
  { accessorKey: 'historyType', header: '이력타입' },
  { accessorKey: 'mainLine', header: '메인라인' },
  { accessorKey: 'subLine', header: '서브라인' },
  { accessorKey: 'station', header: '호기명' },
  { accessorKey: 'equipmentName', header: '설비명' },
  { accessorKey: 'sensorName', header: '센서명' },
  { accessorKey: 'alarmEnabled', header: '알림 활성화 여부' },
  { accessorKey: 'modifierId', header: '수정자' },
  { accessorKey: 'modifierName', header: '수정자명' },
  { accessorKey: 'modifiedAt', header: '수정일시' },
]

// TODO: 실제 알람OFF 이력 API 연결
const rows: AlarmOffRow[] = []
</script>
