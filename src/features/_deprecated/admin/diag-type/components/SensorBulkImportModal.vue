<template>
  <AppModal
    :model-value="modelValue"
    title="센서벌크 가져오기"
    width="min(1000px, calc(100vw - 32px))"
    cancel-label="취소"
    confirm-label="확인"
    :loading="saving"
    :confirm-disabled="!checkedRowIds.length"
    :cancel-disabled="saving"
    :close-on-click-modal="!saving"
    @confirm="handleConfirm"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="sensor-bulk-import-modal">
      <ContentSection class="sensor-bulk-import-modal__content">
        <template #header-left>
          <div class="sensor-bulk-import-modal__title">
            <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)">
              진단타입 목록
            </Typography>
            <span class="sensor-bulk-import-modal__dot" aria-hidden="true" />
            <Typography
              as="span"
              variant="label-lg-m"
              color="var(--color-system-info-500)"
              line-height="1"
            >
              {{ diagTypeCode || '-' }}
            </Typography>
          </div>
        </template>

        <AppTable
          v-model:checked-row-ids="checkedRowIds"
          v-model:page="page"
          v-model:page-size="pageSize"
          :columns="columns"
          :data="rows"
          :total="total"
          :loading="loading"
          selectable
          :get-row-id="(row) => row.id"
          :get-row-selection-label="(row) => `${row.nameKo || '센서벌크'} 선택`"
          empty-text="가져올 센서벌크가 없습니다."
        >
          <template #cell-typeAttribute="{ row }">
            {{ typeAttributeLabel(row.original.typeAttribute) }}
          </template>
        </AppTable>
      </ContentSection>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import {
  getSensorBulkList,
  type SensorBulkResponse,
  syncSensorBulksToSensors,
} from '@/apis/sensors/sensorBulkApi'
import { AppModal, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import type { DataTableRowId } from '@/components/data-table/utils'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { callApi } from '@/utils/api/callApi'

interface SensorBulkImportRow {
  id: number
  diagTypeCode: string
  nameKo: string
  nameEn: string
  sortOrder: string
  unitCode: string
  judgeType: string
  typeAttribute: string
  thresholdWarningMin: string
  thresholdWarningMax: string
  thresholdNormalMin: string
  thresholdNormalMax: string
  thresholdAlertMin: string
  thresholdAlertMax: string
}

const props = defineProps<{
  modelValue: boolean
  diagTypeCode?: string
  typeAttribute?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  synced: []
}>()

const checkedRowIds = ref<DataTableRowId[]>([])
const saving = ref(false)

const { getLabel: typeAttributeLabel } = useCodeOptions('TYPE_ATTRIBUTE')

const columns: AppTableColumn<SensorBulkImportRow>[] = [
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 90 },
  { accessorKey: 'nameKo', header: '센서명(국문)', width: 150 },
  { accessorKey: 'nameEn', header: '센서명(영문)', width: 150 },
  { accessorKey: 'sortOrder', header: '순번', width: 72 },
  { accessorKey: 'unitCode', header: '단위', width: 72 },
  { accessorKey: 'judgeType', header: '판정', width: 100 },
  { accessorKey: 'typeAttribute', header: '카테고리', width: 110 },
  { accessorKey: 'thresholdWarningMin', header: '경고 최소', width: 92 },
  { accessorKey: 'thresholdWarningMax', header: '경고 최대', width: 92 },
  { accessorKey: 'thresholdNormalMin', header: '정상 최소', width: 92 },
  { accessorKey: 'thresholdNormalMax', header: '정상 최대', width: 92 },
  { accessorKey: 'thresholdAlertMin', header: '위험 최소', width: 92 },
  { accessorKey: 'thresholdAlertMax', header: '위험 최대', width: 92 },
]

const { rows, total, loading, page, pageSize, refresh } = useAppTableData<SensorBulkImportRow>(
  async ({ page, pageSize }) => {
    if (!props.diagTypeCode) {
      return { data: [], total: 0 }
    }

    const result = await callApi(
      () =>
        getSensorBulkList({
          page: page - 1,
          size: pageSize,
          sort: ['sortOrder,asc'],
          diagTypeCode: props.diagTypeCode,
          typeAttribute: props.typeAttribute,
        }),
      {
        errorToast: { text: '센서벌크 목록을 불러오지 못했습니다.' },
      },
    )

    if (!result) return

    return {
      data: result.data.map(mapResponseToRow),
      total: result.total,
    }
  },
  { immediate: false },
)

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) {
      return
    }

    checkedRowIds.value = []
    refresh()
  },
)

function toRowString(value: number | undefined): string {
  return value === undefined || value === null ? '' : String(value)
}

function mapResponseToRow(item: SensorBulkResponse): SensorBulkImportRow {
  return {
    id: item.id ?? 0,
    diagTypeCode: item.diagTypeCode ?? '',
    nameKo: item.nameKo ?? '',
    nameEn: item.nameEn ?? '',
    sortOrder: toRowString(item.sortOrder),
    unitCode: item.unitCode ?? '',
    judgeType: item.judgeType ?? '',
    typeAttribute: item.typeAttribute ?? '',
    thresholdWarningMin: toRowString(item.thresholdWarningMin),
    thresholdWarningMax: toRowString(item.thresholdWarningMax),
    thresholdNormalMin: toRowString(item.thresholdNormalMin),
    thresholdNormalMax: toRowString(item.thresholdNormalMax),
    thresholdAlertMin: toRowString(item.thresholdAlertMin),
    thresholdAlertMax: toRowString(item.thresholdAlertMax),
  }
}

async function handleConfirm(): Promise<void> {
  const ids = checkedRowIds.value.filter((id): id is number => typeof id === 'number')

  if (!ids.length) {
    return
  }

  const synced = await callApi(
    async () => {
      await syncSensorBulksToSensors(ids)
      return true
    },
    {
      loading: saving,
      successToast: { text: '센서벌크를 센서 목록에 동기화했습니다.' },
      errorToast: { text: '센서벌크 동기화에 실패했습니다.' },
    },
  )

  if (!synced) {
    return
  }

  emit('synced')
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.sensor-bulk-import-modal {
  display: flex;
  flex-direction: column;
  height: min(548px, calc(100vh - 160px));
  min-height: 0;

  &__content {
    flex: 1 1 auto;
    min-height: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__dot {
    flex-shrink: 0;
    width: 2px;
    height: 2px;
    border-radius: 50%;
    background-color: var(--color-neutral-gray-500);
  }
}
</style>
