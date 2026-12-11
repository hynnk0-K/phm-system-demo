<template>
  <ContentSurface class="plc-table">
    <ContentSection class="plc-table__section">
      <template #header>
        <div class="plc-table__header">
          <div class="plc-table__header-left">
            <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)">
              연결 목록
            </Typography>
            <FilterChips :chips="filterChips" @remove="emit('remove-filter', $event)" />
          </div>

          <div class="plc-table__actions">
            <AppButton size="sm" tone="secondary" @click="() => addRow()">추가</AppButton>
            <AppButton
              size="sm"
              tone="danger"
              variant="line"
              :disabled="!hasCheckedRows"
              @click="handleDelete"
            >
              삭제
            </AppButton>
            <AppButton size="sm" :disabled="!hasCheckedRows" @click="handleSave">저장</AppButton>
          </div>
        </div>
      </template>

      <AppTable
        ref="tableRef"
        v-model:page="page"
        v-model:page-size="pageSize"
        :columns="columns"
        :data="rows"
        :total="total"
        :loading="loading"
        :error="error"
        :get-row-id="(row) => row.id"
        selectable
        edit-status
      >
        <template #cell-plcSetting="{ row }">
          <AppButton
            variant="line"
            size="sm"
            color="var(--color-primary-500)"
            @click="openAssetSettings(row.original)"
          >
            연결
          </AppButton>
        </template>

        <template #cell-systemSetting="{ row }">
          <AppButton
            variant="line"
            size="sm"
            color="var(--color-primary-500)"
            @click="openSystemSettings(row.original)"
          >
            연결
          </AppButton>
        </template>
      </AppTable>
    </ContentSection>

    <PlcAssetSettingsModal
      v-model="isAssetSettingsModalOpen"
      :selected-asset-id="settingsTargetRow?.assetId"
      @select="selectAsset"
    />
    <PlcSystemSettingsModal
      v-model="isSystemSettingsModalOpen"
      :selected-system-id="settingsTargetRow?.systemId"
      @select="selectSystem"
    />
  </ContentSurface>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  type CollectionDevicePlcBackupRequest,
  type CollectionDevicePlcBackupResponse,
  createCollectionDevicePlcBackup,
  deleteCollectionDevicePlcBackups,
  getCollectionDevicePlcBackupList,
  updateCollectionDevicePlcBackup,
} from '@/apis/collectionDevices/plcBackupApi'
import { AppButton, Typography } from '@/components/app'
import { FilterChips } from '@/components/common/filter'
import { ContentSection, ContentSurface } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import type { SearchFilterChip } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'

import type { PlcAssetRow, PlcFilters, PlcRow, PlcSystemRow } from '../types'
import PlcAssetSettingsModal from './PlcAssetSettingsModal.vue'
import PlcSystemSettingsModal from './PlcSystemSettingsModal.vue'

const props = defineProps<{
  appliedFilters: PlcFilters
  filterChips: SearchFilterChip[]
}>()

const emit = defineEmits<{
  'remove-filter': [key: string]
}>()

const tableRef = useTemplateRef<AppTableRef<PlcRow>>('tableRef')
const isAssetSettingsModalOpen = ref(false)
const isSystemSettingsModalOpen = ref(false)
const settingsTargetRow = ref<PlcRow>()

const columns: AppTableColumn<PlcRow>[] = [
  { accessorKey: 'plcId', header: 'PLC ID' },
  { accessorKey: 'assetId', header: 'Asset ID' },
  { accessorKey: 'assetName', header: 'Asset명' },
  { id: 'plcSetting', header: 'PLC 설정', width: 96 },
  { accessorKey: 'systemId', header: 'System ID' },
  { accessorKey: 'systemName', header: 'System명' },
  { accessorKey: 'ip', header: 'IP' },
  { id: 'systemSetting', header: '시스템 설정', width: 112 },
]

function mapResponseToRow(item: CollectionDevicePlcBackupResponse): PlcRow {
  return {
    id: item.id,
    plcId: item.plcId ?? '',
    interfaceId: item.interfaceId,
    equipmentDiagId: item.equipmentDiagId,
    assetId: item.assetId,
    assetName: item.plcName ?? '',
    systemId: '',
    systemName: '',
    ip: '',
  }
}

const { rows, total, loading, error, page, pageSize, refresh } = useAppTableData<PlcRow>(
  async ({ page, pageSize }) => {
    const result = await callApi(() => getCollectionDevicePlcBackupList({ size: 1000 }), {
      errorToast: { text: 'PLC 백업 디바이스 목록을 불러오지 못했습니다.' },
    })
    if (!result) return

    const mapped = result.data.map(mapResponseToRow)
    const { plcId, assetId, systemId } = props.appliedFilters
    const filtered = mapped.filter((row) => {
      if (plcId && !row.plcId.includes(plcId)) return false
      if (assetId && !`${row.assetId} ${row.assetName}`.includes(assetId)) return false
      if (systemId && !`${row.systemId} ${row.systemName}`.includes(systemId)) return false
      return true
    })

    const start = (page - 1) * pageSize
    return { data: filtered.slice(start, start + pageSize), total: filtered.length }
  },
)

const { hasCheckedRows, updateField, addRow, deleteCheckedRows, saveCheckedRows } =
  useAppTableEditing<PlcRow>({
    tableRef,
    rows,
    total,
    refresh,
    createRow: () => ({
      plcId: '',
      interfaceId: undefined,
      equipmentDiagId: undefined,
      assetId: '',
      assetName: '',
      systemId: '',
      systemName: '',
      ip: '',
    }),
  })

function toPlcBackupRequest(row: PlcRow): CollectionDevicePlcBackupRequest | undefined {
  if (row.interfaceId == null) return undefined
  return {
    interfaceId: row.interfaceId,
    equipmentDiagId: row.equipmentDiagId ?? 0,
    assetId: row.assetId,
    location: '',
    plcName: row.assetName,
  }
}

async function handleDelete(): Promise<void> {
  await deleteCheckedRows({
    request: (ids) => deleteCollectionDevicePlcBackups(ids),
  })
}

async function handleSave(): Promise<void> {
  await saveCheckedRows({
    requiredFields: ['systemId'],
    toPayload: toPlcBackupRequest,
    create: (payload) => createCollectionDevicePlcBackup(payload),
    update: (id, payload) => updateCollectionDevicePlcBackup(id, payload),
  })
}

function openAssetSettings(row: PlcRow): void {
  settingsTargetRow.value = row
  isAssetSettingsModalOpen.value = true
}

function openSystemSettings(row: PlcRow): void {
  settingsTargetRow.value = row
  isSystemSettingsModalOpen.value = true
}

function selectAsset(asset: PlcAssetRow): void {
  const targetRow = settingsTargetRow.value
  if (!targetRow) return

  updateField(targetRow, 'equipmentDiagId', asset.id)
  updateField(targetRow, 'assetId', asset.assetId)
  updateField(targetRow, 'assetName', asset.assetName)
  settingsTargetRow.value = undefined
}

function selectSystem(system: PlcSystemRow): void {
  const targetRow = settingsTargetRow.value
  if (!targetRow) return

  updateField(targetRow, 'interfaceId', system.id)
  updateField(targetRow, 'systemId', system.systemId)
  updateField(targetRow, 'systemName', system.systemName)
  updateField(targetRow, 'ip', system.ip)
  settingsTargetRow.value = undefined
}
</script>

<style scoped lang="scss">
.plc-table {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px;

  &__section {
    flex: 1 1 auto;
    min-height: 0;
    gap: 0;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
    min-width: 0;
    height: 32px;
    padding-bottom: 16px;
  }

  &__header-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  &__actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 8px;
  }
}
</style>
