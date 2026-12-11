<template>
  <ContentSection title="PLC백업 목록" class="plc-backup-table">
    <template #header-right>
      <AppButton size="sm" variant="line" @click="openAlarmListModal">알람목록</AppButton>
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
      :get-row-id="(row) => row.id"
      empty-text="PLC 백업 목록이 없습니다."
    >
      <template #cell-status="{ row }">
        <AppChip
          :variant="normalizeStatus(row.original.status)"
          :label="getStatusLabel(normalizeStatus(row.original.status))"
        />
      </template>

      <template #cell-backupAt="{ row }">
        {{ formatDateTimeWithSeconds(row.original.backupAt) }}
      </template>

      <template #cell-lastCollectedAt="{ row }">
        {{ formatDateTimeWithSeconds(row.original.lastCollectedAt) }}
      </template>

      <template #cell-backupFile>
        <AppButton size="sm" variant="line" color="var(--color-primary-500)">링크</AppButton>
      </template>
    </AppTable>

    <PlcBackupAlarmListModal v-model="alarmListModalOpen" :node-id="props.nodeId" />
  </ContentSection>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import {
  type CollectionDevicePlcBackupResponse,
  getCollectionDevicePlcBackupList,
} from '@/apis/collectionDevices/plcBackupApi'
import { AppButton, AppChip } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import type { HealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds } from '@/utils/date'

import type { PlcBackupFilters } from '../types'
import PlcBackupAlarmListModal from './PlcBackupAlarmListModal.vue'

const props = defineProps<{
  nodeId?: number
  appliedFilters: PlcBackupFilters
}>()

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
const alarmListModalOpen = ref(false)

const columns: AppTableColumn<CollectionDevicePlcBackupResponse>[] = [
  { id: 'status', accessorKey: 'status', header: '구분', width: 80 },
  { accessorKey: 'plcId', header: 'PLC ID', width: 160 },
  { accessorKey: 'location', header: '위치', width: 180 },
  { accessorKey: 'plcName', header: '장비', width: 160 },
  { accessorKey: 'assetId', header: 'Asset ID', width: 336 },
  { accessorKey: 'backupAt', header: '최종 백업 일시', width: 180 },
  { accessorKey: 'lastCollectedAt', header: '최종 업데이트 일시', width: 180 },
  { id: 'backupFile', header: '백업 파일', width: 120, enableSorting: false },
]

const { rows, total, loading, error, page, pageSize, sort } =
  useAppTableData<CollectionDevicePlcBackupResponse>(
    async ({ page: currentPage, pageSize: currentPageSize, sort }) => {
      const { plcId, location, equipment } = props.appliedFilters
      const result = await callApi(
        () =>
          getCollectionDevicePlcBackupList({
            page: currentPage - 1,
            size: currentPageSize,
            sort,
            nodeId: props.nodeId,
            plcId: plcId || undefined,
            location: location || undefined,
            plcName: equipment || undefined,
          }),
        { errorToast: { text: 'PLC 백업 목록을 불러오지 못했습니다.' } },
      )
      if (!result) return

      return { data: result.data, total: result.total }
    },
    { refreshDeps: () => [props.nodeId] },
  )

// 외부 raw 코드 처리 (0=alert, 1·2=normal).
function normalizeStatus(status?: number): HealthStatus {
  return status === 0 ? 'alert' : 'normal'
}

function openAlarmListModal(): void {
  alarmListModalOpen.value = true
}
</script>

<style scoped lang="scss">
.plc-backup-table {
  flex: 1 1 auto;
  min-height: 0;
}
</style>
