<template>
  <ContentSection title="센서 목록" class="diag-type-sensor-table">
    <template #header-right>
      <AppButton size="sm" tone="secondary" :disabled="!equipmentDiagId" @click="handleOpenImport">
        추가
      </AppButton>
      <AppButton
        size="sm"
        tone="danger"
        variant="line"
        :disabled="!hasCheckedRows"
        @click="handleDelete"
      >
        삭제
      </AppButton>
      <AppButton
        size="sm"
        variant="line"
        tone="secondary"
        :disabled="!equipmentDiagId"
        @click="handleOpenSync"
      >
        동기화
      </AppButton>
      <AppButton
        size="sm"
        variant="line"
        tone="secondary"
        :disabled="!equipmentDiagId"
        @click="openCodeList"
      >
        코드리스트
      </AppButton>
      <AppButton size="sm" :disabled="!hasCheckedRows" @click="handleSave">저장</AppButton>
    </template>

    <AppTable
      ref="tableRef"
      v-model:page="page"
      v-model:page-size="pageSize"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      selectable
      editable
      edit-status
      :get-row-id="(row) => row.id"
    >
      <template v-if="!equipmentDiagId" #empty>진단타입을 선택해 주세요.</template>

      <template #edit-cell-nameKo="{ row }">
        <AppInput
          :model-value="row.original.nameKo"
          size="sm"
          full-width
          placeholder="입력"
          :error="hasFieldError(row.original, 'nameKo')"
          error-message=""
          @update:model-value="(value) => updateField(row.original, 'nameKo', value)"
        />
      </template>

      <template #edit-cell-nameEn="{ row }">
        <AppInput
          :model-value="row.original.nameEn"
          size="sm"
          full-width
          placeholder="입력"
          @update:model-value="(value) => updateField(row.original, 'nameEn', value)"
        />
      </template>

      <template #cell-typeAttribute="{ row }">
        {{ typeAttributeLabel(row.original.typeAttribute) }}
      </template>

      <template #cell-unitCode="{ row }">
        {{ unitLabel(row.original.unitCode) }}
      </template>

      <template #cell-judgeType="{ row }">
        {{ judgeTypeLabel(row.original.judgeType) }}
      </template>

      <template #edit-cell-judgeType="{ row }">
        <AppSelect
          :model-value="row.original.judgeType"
          :options="judgeTypeOptions"
          size="sm"
          full-width
          placeholder="선택"
          @update:model-value="(value) => updateJudgeType(row.original, value)"
        />
      </template>

      <template #cell-thresholdSetting="{ row }">
        <AppButton
          size="sm"
          variant="line"
          tone="secondary"
          :disabled="!isRangeJudgeType(row.original.judgeType)"
          @click.stop="openThresholdSettings(row.original)"
        >
          설정
        </AppButton>
      </template>

      <template #edit-cell-sortOrder="{ row }">
        <AppInput
          :model-value="row.original.sortOrder"
          type="number"
          size="sm"
          full-width
          placeholder="입력"
          @update:model-value="(value) => updateField(row.original, 'sortOrder', value)"
        />
      </template>
    </AppTable>

    <ThresholdSettingsModal
      v-model="isThresholdModalOpen"
      :row="selectedRow"
      :saving="thresholdSaving"
      @apply="applyThresholdSettings"
      @update:model-value="handleThresholdModalVisibility"
    />
    <CodeListSettingsModal v-model="isCodeListModalOpen" :equipment-diag-id="equipmentDiagId" />
    <SensorBulkImportModal
      v-model="isSensorBulkImportModalOpen"
      :diag-type-code="diagTypeCode"
      :type-attribute="typeAttribute"
      @synced="refresh"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  createSensor,
  deleteSensors,
  getSensorList,
  type SensorRequest,
  type SensorResponse,
  syncSensorsFromBulk,
  updateSensor,
} from '@/apis/sensors/sensorApi'
import { AppButton, AppInput, AppSelect } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import ThresholdSettingsModal from '@/features/admin/sensor-bulk/threshold/ThresholdSettingsModal.vue'
import { useThresholdSettings } from '@/features/admin/sensor-bulk/threshold/useThresholdSettings'
import { callApi } from '@/utils/api/callApi'
import { optionalNumber, optionalText } from '@/utils/convert'
import { feedback } from '@/utils/feedback'

import CodeListSettingsModal from './CodeListSettingsModal.vue'
import SensorBulkImportModal from './SensorBulkImportModal.vue'

interface SensorRow extends AppTableEditableRow {
  diagTypeCode: string
  unitCode: string
  typeAttribute: string
  nameKo: string
  judgeType: string
  thresholdAlertMax: string
  thresholdAlertMin: string
  thresholdWarningMax: string
  thresholdWarningMin: string
  thresholdNormalMax: string
  thresholdNormalMin: string
  sortOrder: string
  sensorBulkId: number | undefined
  typeCode: string
  tagName: string
  nameEn: string
  description: string
  secondaryAttribute: string
  supportsTimeSeriesPlot: boolean
  isAlarmTarget: boolean
  isAlarmActive: boolean
  hysteresisCount: string
  hysteresisDurationMs: string
  isUse: boolean
}

const props = defineProps<{
  equipmentDiagId?: number
  diagTypeCode?: string
  typeAttribute?: string
}>()

const tableRef = useTemplateRef<AppTableRef<SensorRow>>('tableRef')
const isCodeListModalOpen = ref(false)
const isSensorBulkImportModalOpen = ref(false)

const { getLabel: unitLabel } = useCodeOptions('UNIT')
const { options: judgeTypeOptions, getLabel: judgeTypeLabel } = useCodeOptions('SENSOR_JUDGE_TYPE')
const { getLabel: typeAttributeLabel } = useCodeOptions('TYPE_ATTRIBUTE')

const columns: AppTableColumn<SensorRow>[] = [
  { accessorKey: 'unitCode', header: '측정단위', width: 100 },
  { accessorKey: 'typeAttribute', header: '타입속성', width: 120 },
  { accessorKey: 'nameKo', header: '센서명(국문)', width: 150 },
  { accessorKey: 'nameEn', header: '센서명(영문)', width: 150 },
  { accessorKey: 'judgeType', header: '판정', width: 96 },
  { id: 'thresholdSetting', header: '임계치 설정', width: 96 },
  { accessorKey: 'thresholdAlertMax', header: '위험 최대', width: 92 },
  { accessorKey: 'thresholdAlertMin', header: '위험 최소', width: 92 },
  { accessorKey: 'thresholdWarningMax', header: '경고 최대', width: 92 },
  { accessorKey: 'thresholdWarningMin', header: '경고 최소', width: 92 },
  { accessorKey: 'thresholdNormalMax', header: '정상 최대', width: 92 },
  { accessorKey: 'thresholdNormalMin', header: '정상 최소', width: 92 },
  { accessorKey: 'sortOrder', header: '순서', width: 72 },
]

const { rows, total, loading, page, pageSize, refresh } = useAppTableData<SensorRow>(
  async ({ page, pageSize }) => {
    if (!props.equipmentDiagId) {
      return { data: [], total: 0 }
    }

    const result = await callApi(
      () =>
        getSensorList({
          page: page - 1,
          size: pageSize,
          sort: ['sortOrder,asc'],
          equipmentDiagId: props.equipmentDiagId,
        }),
      {
        errorToast: { text: '센서 목록을 불러오지 못했습니다.' },
      },
    )
    if (!result) return
    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
  {
    refreshDeps: () => [props.equipmentDiagId],
  },
)

function toRowString(value: number | undefined): string {
  return value === undefined || value === null ? '' : String(value)
}

function mapResponseToRow(item: SensorResponse): SensorRow {
  return {
    id: item.id ?? 0,
    diagTypeCode: props.diagTypeCode ?? '',
    unitCode: item.unitCode ?? '',
    typeAttribute: item.typeAttribute ?? '',
    nameKo: item.nameKo ?? '',
    judgeType: item.judgeType ?? '',
    thresholdAlertMax: toRowString(item.thresholdAlertMax),
    thresholdAlertMin: toRowString(item.thresholdAlertMin),
    thresholdWarningMax: toRowString(item.thresholdWarningMax),
    thresholdWarningMin: toRowString(item.thresholdWarningMin),
    thresholdNormalMax: toRowString(item.thresholdNormalMax),
    thresholdNormalMin: toRowString(item.thresholdNormalMin),
    sortOrder: toRowString(item.sortOrder),
    sensorBulkId: item.sensorBulkId,
    typeCode: item.typeCode ?? '',
    tagName: item.tagName ?? '',
    nameEn: item.nameEn ?? '',
    description: item.description ?? '',
    secondaryAttribute: item.secondaryAttribute ?? '',
    supportsTimeSeriesPlot: item.supportsTimeSeriesPlot ?? false,
    isAlarmTarget: item.isAlarmTarget ?? false,
    isAlarmActive: item.isAlarmActive ?? false,
    hysteresisCount: toRowString(item.hysteresisCount),
    hysteresisDurationMs: toRowString(item.hysteresisDurationMs),
    isUse: item.isUse ?? true,
  }
}

const { hasCheckedRows, updateField, deleteCheckedRows, saveCheckedRows, hasFieldError } =
  useAppTableEditing<SensorRow>({
    tableRef,
    rows,
    total,
    refresh,
    createRow: () => mapResponseToRow({}),
  })

function toSensorRequest(row: SensorRow): SensorRequest {
  return {
    sensorBulkId: row.sensorBulkId,
    equipmentDiagId: props.equipmentDiagId,
    sortOrder: optionalNumber(row.sortOrder),
    typeCode: optionalText(row.typeCode),
    tagName: optionalText(row.tagName),
    nameKo: row.nameKo.trim(),
    nameEn: optionalText(row.nameEn),
    description: optionalText(row.description),
    unitCode: optionalText(row.unitCode),
    typeAttribute: optionalText(row.typeAttribute),
    secondaryAttribute: optionalText(row.secondaryAttribute),
    judgeType: optionalText(row.judgeType),
    thresholdNormalMin: optionalNumber(row.thresholdNormalMin),
    thresholdNormalMax: optionalNumber(row.thresholdNormalMax),
    thresholdWarningMin: optionalNumber(row.thresholdWarningMin),
    thresholdWarningMax: optionalNumber(row.thresholdWarningMax),
    thresholdAlertMin: optionalNumber(row.thresholdAlertMin),
    thresholdAlertMax: optionalNumber(row.thresholdAlertMax),
    supportsTimeSeriesPlot: row.supportsTimeSeriesPlot,
    isAlarmTarget: row.isAlarmTarget,
    isAlarmActive: row.isAlarmActive,
    hysteresisCount: optionalNumber(row.hysteresisCount),
    hysteresisDurationMs: optionalNumber(row.hysteresisDurationMs),
    isUse: row.isUse,
  }
}

async function handleDelete(): Promise<void> {
  await deleteCheckedRows({ request: (ids) => deleteSensors(ids) })
}

async function handleSave(): Promise<void> {
  if (!props.equipmentDiagId) return

  await saveCheckedRows({
    requiredFields: ['nameKo'],
    toPayload: (row) => toSensorRequest(row),
    create: (payload) => createSensor(payload),
    update: (id, payload) => updateSensor(id, payload),
  })
}

function handleOpenImport(): void {
  isSensorBulkImportModalOpen.value = true
}

async function handleOpenSync(): Promise<void> {
  if (!props.equipmentDiagId) return

  const confirmed = await feedback.confirm({
    title: '동기화',
    message: '모든 항목을 새로 가져오겠습니까?',
  })
  if (!confirmed) return

  const equipmentDiagId = props.equipmentDiagId
  const synced = await callApi(
    async () => {
      await syncSensorsFromBulk([equipmentDiagId])
      return true
    },
    {
      successToast: { text: '동기화되었습니다.' },
      errorToast: { text: '동기화에 실패했습니다.' },
    },
  )
  if (!synced) return

  await refresh()
}

const {
  isThresholdModalOpen,
  thresholdSaving,
  selectedRow,
  isRangeJudgeType,
  updateJudgeType,
  openThresholdSettings,
  handleThresholdModalVisibility,
  applyThresholdSettings,
} = useThresholdSettings<SensorRow, SensorRequest>({
  setField: (row, field, value) => updateField(row, field, value),
  refresh,
  toPayload: toSensorRequest,
  create: createSensor,
  update: updateSensor,
})

function openCodeList(): void {
  isCodeListModalOpen.value = true
}
</script>

<style scoped lang="scss">
.diag-type-sensor-table {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
}
</style>
