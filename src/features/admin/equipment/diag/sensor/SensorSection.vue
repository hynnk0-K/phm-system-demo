<template>
  <ContentSection :title="phmId ? `${phmId} 의 태그 목록` : '태그 목록'" class="sensor-section">
    <template #header-right>
      <AppButton
        class="sensor-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!equipmentDiagId"
        @click="handleOpenImport"
      >
        <span class="sensor-section__button-content">
          추가
          <Icon name="add" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="sensor-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!hasCheckedRows"
        @click="handleDelete"
      >
        <span class="sensor-section__button-content">
          삭제
          <Icon name="delete" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="sensor-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!equipmentDiagId"
        @click="handleOpenSync"
      >
        <span class="sensor-section__button-content">
          동기화
          <Icon name="sync" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        v-if="CODE_LIST_ENABLED"
        class="sensor-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!equipmentDiagId"
        @click="openCodeList"
      >
        <span class="sensor-section__button-content">
          코드리스트
          <Icon name="open_in_new" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="sensor-section__action-button"
        size="sm"
        variant="ghost"
        :disabled="!hasCheckedRows"
        @click="handleSave"
      >
        <span class="sensor-section__button-content">
          저장
          <Icon name="save" :size="16" color="currentColor" />
        </span>
      </AppButton>
    </template>

    <AppTable
      ref="tableRef"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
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

      <!-- 마스터(센서벌크) 유래 필드는 읽기 전용 -->

      <template #cell-unitCode="{ row }">
        {{ unitLabel(row.original.unitCode) }}
      </template>

      <template #cell-secondaryAttribute="{ row }">
        {{ tagTapTypeLabel(row.original.secondaryAttribute) }}
      </template>

      <template #cell-judgeType="{ row }">
        {{ judgeTypeLabel(row.original.judgeType) }}
      </template>

      <template #cell-thresholdSetting="{ row }">
        <AppButton
          v-if="isRangeJudgeType(row.original.judgeType)"
          size="sm"
          variant="line"
          tone="secondary"
          @click.stop="openThresholdSettings(row.original)"
        >
          설정
        </AppButton>
        <div v-else-if="row.original.judgeType === 'BOOL'" class="sensor-section__bool">
          <span>위험 : True</span>
          <span>정상 : False</span>
        </div>
        <div v-else-if="row.original.judgeType === 'BOOL_INV'" class="sensor-section__bool">
          <span>위험 : False</span>
          <span>정상 : True</span>
        </div>
      </template>

      <template #cell-hysteresisCount="{ row }">
        {{ isAnalogJudgeType(row.original.judgeType) ? row.original.hysteresisCount : '' }}
      </template>

      <template #edit-cell-hysteresisCount="{ row }">
        <AppInput
          v-if="isAnalogJudgeType(row.original.judgeType)"
          :model-value="row.original.hysteresisCount"
          type="number"
          size="sm"
          full-width
          placeholder="입력"
          @update:model-value="(value) => updateField(row.original, 'hysteresisCount', value)"
        />
      </template>

      <template #cell-hysteresisDurationSec="{ row }">
        {{
          isDigitalJudgeType(row.original.judgeType)
            ? msToSeconds(row.original.hysteresisDurationMs)
            : ''
        }}
      </template>

      <template #edit-cell-hysteresisDurationSec="{ row }">
        <AppInput
          v-if="isDigitalJudgeType(row.original.judgeType)"
          :model-value="msToSeconds(row.original.hysteresisDurationMs)"
          type="number"
          size="sm"
          full-width
          placeholder="입력"
          @update:model-value="
            (value) => updateField(row.original, 'hysteresisDurationMs', secondsToMs(String(value)))
          "
        />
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

      <template #cell-isAlarmTarget="{ row }">
        <AppSwitch
          :model-value="row.original.isAlarmTarget"
          :aria-label="`${row.original.nameKo || '센서'} 태그 알람`"
          :disabled="!isEditing(row.original)"
          @update:model-value="(checked) => updateField(row.original, 'isAlarmTarget', checked)"
        />
      </template>

      <template #cell-isHysteresisUsed="{ row }">
        <AppSwitch
          :model-value="row.original.isHysteresisUsed"
          :aria-label="`${row.original.nameKo || '센서'} 히스테리시스`"
          :disabled="!isEditing(row.original)"
          @update:model-value="(checked) => updateField(row.original, 'isHysteresisUsed', checked)"
        />
      </template>

      <template #cell-isUse="{ row }">
        <AppSwitch
          :model-value="row.original.isUse"
          :aria-label="`${row.original.nameKo || '센서'} 사용 여부`"
          :disabled="!isEditing(row.original)"
          @update:model-value="(checked) => updateField(row.original, 'isUse', checked)"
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
    <CodeListSettingsModal
      v-if="CODE_LIST_ENABLED"
      v-model="isCodeListModalOpen"
      :equipment-diag-id="equipmentDiagId"
    />
    <SensorBulkImportModal
      v-model="isSensorBulkImportModalOpen"
      :equipment-id="equipmentId"
      :equipment-diag-id="equipmentDiagId"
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
import { AppButton, AppInput, AppSwitch, Icon } from '@/components/app'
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
import {
  isAnalogJudgeType,
  isDigitalJudgeType,
  msToSeconds,
  secondsToMs,
} from '@/features/admin/sensor-bulk/threshold/sensorJudgeType'
import ThresholdSettingsModal from '@/features/admin/sensor-bulk/threshold/ThresholdSettingsModal.vue'
import { useThresholdSettings } from '@/features/admin/sensor-bulk/threshold/useThresholdSettings'
import { callApi } from '@/utils/api/callApi'
import { optionalNumber, optionalText, toInputText } from '@/utils/convert'
import { formatDateTime } from '@/utils/date'
import { feedback } from '@/utils/feedback'

import CodeListSettingsModal from './CodeListSettingsModal.vue'
import SensorBulkImportModal from './SensorBulkImportModal.vue'

interface SensorRow extends AppTableEditableRow {
  diagTypeCode: string
  typeAttribute: string
  nameKo: string
  nameEn: string
  unitCode: string
  secondaryAttribute: string
  judgeType: string
  thresholdAlertMax: string
  thresholdAlertMin: string
  thresholdWarningMax: string
  thresholdWarningMin: string
  thresholdNormalMax: string
  thresholdNormalMin: string
  hysteresisCount: string
  hysteresisDurationMs: string
  isHysteresisUsed: boolean
  isAlarmTarget: boolean
  isAlarmActive: boolean
  isUse: boolean
  updatedAt: string
  updatedByName: string
  // 테이블의 '순서' 컬럼에 표시되며 사용자가 편집할 수 있다.
  sortOrder: string
  sensorBulkId: number | undefined
  typeCode: string
  tagName: string
  description: string
  supportsTimeSeriesPlot: boolean
}

const props = defineProps<{
  equipmentId?: number
  equipmentDiagId?: number
  phmId?: string
  diagTypeCode?: string
  typeAttribute?: string
}>()

const tableRef = useTemplateRef<AppTableRef<SensorRow>>('tableRef')
// 코드리스트 버튼·설정 모달 노출 여부 (2026-12-09 회의: 설비 관리에서 숨김).
// 모달 코드와 API는 남겨 두었으니 다시 쓰려면 true로 바꾼다.
const CODE_LIST_ENABLED = false
const isCodeListModalOpen = ref(false)
const isSensorBulkImportModalOpen = ref(false)

const { getLabel: unitLabel } = useCodeOptions('MEASURE_UNIT')
const { getLabel: judgeTypeLabel } = useCodeOptions('SENSOR_JUDGE_TYPE')
const { getLabel: tagTapTypeLabel } = useCodeOptions('TAG_TAP_TYPE')

const columns: AppTableColumn<SensorRow>[] = [
  { accessorKey: 'tagName', header: '태그 코드', width: 180 },
  { accessorKey: 'nameKo', header: '태그명', width: 150 },
  { accessorKey: 'unitCode', header: '단위', width: 90 },
  { accessorKey: 'secondaryAttribute', header: '탭 분류', width: 140 },
  { accessorKey: 'judgeType', header: '판정 타입', width: 140 },
  { id: 'thresholdSetting', header: '기준 임계치', width: 96, enableSorting: false },
  { accessorKey: 'hysteresisCount', header: '지속 횟수', width: 90 },
  {
    id: 'hysteresisDurationSec',
    accessorKey: 'hysteresisDurationMs',
    header: '지속 시간(초)',
    width: 110,
    sortField: 'hysteresisDurationMs',
  },
  { id: 'sortOrder', accessorKey: 'sortOrder', header: '순서', width: 100 },
  { accessorKey: 'updatedAt', header: '수정일', width: 150 },
  { accessorKey: 'updatedByName', header: '수정자', width: 100 },
  { id: 'isAlarmTarget', accessorKey: 'isAlarmTarget', header: '태그 알람', width: 96 },
  { id: 'isHysteresisUsed', accessorKey: 'isHysteresisUsed', header: '히스테리시스', width: 110 },
  { id: 'isUse', accessorKey: 'isUse', header: '사용 여부', width: 96 },
]

const { rows, total, loading, page, pageSize, sort, refresh } = useAppTableData<SensorRow>(
  async ({ page, pageSize, sort }) => {
    if (!props.equipmentId || !props.diagTypeCode) {
      return { data: [], total: 0 }
    }

    const result = await callApi(
      () =>
        getSensorList({
          page: page - 1,
          size: pageSize,
          sort: sort ?? ['sortOrder,asc', 'id,asc'],
          equipmentId: props.equipmentId,
          diagTypeCode: props.diagTypeCode,
        }),
      {
        errorToast: { text: '센서 목록을 불러오지 못했습니다.' },
      },
    )
    if (!result) return
    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
  {
    refreshDeps: () => [props.equipmentId, props.diagTypeCode],
  },
)

function mapResponseToRow(item: SensorResponse): SensorRow {
  return {
    id: item.id ?? 0,
    diagTypeCode: props.diagTypeCode ?? '',
    typeAttribute: item.typeAttribute ?? '',
    nameKo: item.nameKo ?? '',
    nameEn: item.nameEn ?? '',
    unitCode: item.unitCode ?? '',
    secondaryAttribute: item.secondaryAttribute ?? '',
    judgeType: item.judgeType ?? '',
    thresholdAlertMax: toInputText(item.thresholdAlertMax),
    thresholdAlertMin: toInputText(item.thresholdAlertMin),
    thresholdWarningMax: toInputText(item.thresholdWarningMax),
    thresholdWarningMin: toInputText(item.thresholdWarningMin),
    thresholdNormalMax: toInputText(item.thresholdNormalMax),
    thresholdNormalMin: toInputText(item.thresholdNormalMin),
    hysteresisCount: toInputText(item.hysteresisCount),
    hysteresisDurationMs: toInputText(item.hysteresisDurationMs),
    isHysteresisUsed: item.isHysteresisUsed ?? false,
    isAlarmTarget: item.isAlarmTarget ?? false,
    isAlarmActive: item.isAlarmActive ?? false,
    isUse: item.isUse ?? true,
    updatedAt: formatDateTime(item.updatedAt),
    updatedByName: item.updatedByName ?? item.updatedBy ?? '',
    sortOrder: toInputText(item.sortOrder),
    sensorBulkId: item.sensorBulkId,
    typeCode: item.typeCode ?? '',
    tagName: item.tagName ?? '',
    description: item.description ?? '',
    supportsTimeSeriesPlot: item.supportsTimeSeriesPlot ?? false,
  }
}

const { hasCheckedRows, isEditing, updateField, deleteCheckedRows, saveCheckedRows } =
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
    isHysteresisUsed: row.isHysteresisUsed,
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
  openThresholdSettings,
  handleThresholdModalVisibility,
  applyThresholdSettings,
} = useThresholdSettings<SensorRow, SensorRequest>({
  setField: (row, field, value) => updateField(row, field, value),
  refresh,
  toPayload: toSensorRequest,
  create: createSensor,
  update: updateSensor,
  // 추가/수정 중인 행은 임계치를 즉시 저장하지 않고 행 저장 시 함께 보낸다.
  isRowPending: (row) => isEditing(row) || row.status === 'added' || row.status === 'edited',
})

function openCodeList(): void {
  isCodeListModalOpen.value = true
}
</script>

<style scoped lang="scss">
.sensor-section {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;

  &__button-content {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__action-button.app-button--sm {
    padding-inline: 8px;
  }

  &__bool {
    display: flex;
    flex-direction: column;
  }
}
</style>
