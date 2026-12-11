<template>
  <ContentSurface :padding="16">
    <ContentSection title="태그 목록" class="sensor-bulk-table">
      <template #header-right>
        <AppButton
          class="sensor-bulk-table__action-button"
          size="sm"
          variant="ghost"
          @click="() => addRow()"
        >
          <span class="sensor-bulk-table__button-content">
            추가
            <Icon name="add" :size="16" color="currentColor" />
          </span>
        </AppButton>
        <AppButton
          class="sensor-bulk-table__action-button"
          size="sm"
          variant="ghost"
          :disabled="!hasCheckedRows"
          @click="handleDelete"
        >
          <span class="sensor-bulk-table__button-content">
            삭제
            <Icon name="delete" :size="16" color="currentColor" />
          </span>
        </AppButton>
        <AppButton
          class="sensor-bulk-table__action-button"
          size="sm"
          variant="ghost"
          :disabled="!hasCheckedRows"
          @click="handleSync"
        >
          <span class="sensor-bulk-table__button-content">
            동기화
            <Icon name="sync" :size="16" color="currentColor" />
          </span>
        </AppButton>
        <AppButton
          class="sensor-bulk-table__action-button"
          size="sm"
          variant="ghost"
          :loading="isExcelTemplateDownloading"
          @click="handleExcelTemplateDownload"
        >
          <span class="sensor-bulk-table__button-content">
            양식 다운로드
            <Icon name="download" :size="16" color="currentColor" />
          </span>
        </AppButton>
        <AppButton
          class="sensor-bulk-table__action-button"
          size="sm"
          variant="ghost"
          :loading="isExcelUploading"
          @click="openExcelFilePicker"
        >
          <span class="sensor-bulk-table__button-content">
            엑셀업로드
            <Icon name="upload_file" :size="16" color="currentColor" />
          </span>
        </AppButton>
        <AppButton
          class="sensor-bulk-table__action-button"
          size="sm"
          variant="ghost"
          :disabled="!hasCheckedRows"
          @click="handleSave"
        >
          <span class="sensor-bulk-table__button-content">
            저장
            <Icon name="save" :size="16" color="currentColor" />
          </span>
        </AppButton>
      </template>

      <input
        ref="excelFileInputRef"
        class="sensor-bulk-table__file-input"
        type="file"
        accept=".xlsx,.csv"
        @change="handleExcelFileChange"
      />

      <AppTable
        ref="tableRef"
        v-model:page="page"
        v-model:page-size="pageSize"
        v-model:sort="sort"
        :columns="columns"
        :data="rows"
        :total="total"
        :loading="loading"
        :error="error"
        selectable
        show-row-number
        row-number-label="No"
        editable
        edit-status
        :get-row-id="(row) => row.id"
      >
        <template #cell-mainlineName="{ row }">
          {{ getMainlineName(row.original.sublineId) }}
        </template>

        <template #edit-cell-sublineName="{ row }">
          <AppSelect
            :model-value="row.original.sublineId"
            :options="sublineOptions"
            size="sm"
            full-width
            placeholder="선택"
            :error="hasFieldError(row.original, 'sublineId')"
            error-message=""
            @update:model-value="(value) => changeSubline(row.original, value)"
          />
        </template>

        <template #edit-cell-unitName="{ row }">
          <AppSelect
            :model-value="row.original.unitName"
            :options="getUnitOptions(row.original)"
            :disabled="row.original.sublineId == null"
            size="sm"
            full-width
            placeholder="선택"
            :error="hasFieldError(row.original, 'unitName')"
            error-message=""
            @update:model-value="(value) => updateField(row.original, 'unitName', value)"
          />
        </template>

        <template #cell-diagTypeCode="{ row }">
          {{ diagTypeLabel(row.original.diagTypeCode) }}
        </template>

        <template #edit-cell-diagTypeCode="{ row }">
          <AppSelect
            :model-value="row.original.diagTypeCode"
            :options="diagTypeOptions()"
            size="sm"
            full-width
            placeholder="선택"
            @update:model-value="(value) => updateField(row.original, 'diagTypeCode', value)"
          />
        </template>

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

        <template #edit-cell-tagName="{ row }">
          <AppInput
            :model-value="row.original.tagName"
            size="sm"
            full-width
            placeholder="입력"
            @update:model-value="(value) => updateField(row.original, 'tagName', value)"
          />
        </template>

        <template #cell-unitCode="{ row }">
          {{ unitLabel(row.original.unitCode) }}
        </template>

        <!-- 단위는 정해진 목록이 없어 직접 입력한다. 기존 코드 값은 표시할 때만 명칭으로 바꾼다. -->
        <template #edit-cell-unitCode="{ row }">
          <AppInput
            :model-value="row.original.unitCode"
            size="sm"
            full-width
            placeholder="입력"
            @update:model-value="(value) => updateField(row.original, 'unitCode', value)"
          />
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
            @update:model-value="(value) => changeJudgeType(row.original, value)"
          />
        </template>

        <template #cell-thresholdSetting="{ row }">
          <AppButton
            v-if="isRangeJudgeType(row.original.judgeType)"
            size="sm"
            variant="line"
            tone="primary"
            @click="openThresholdSettings(row.original)"
          >
            설정
          </AppButton>
          <div v-else-if="row.original.judgeType === 'BOOL'" class="sensor-bulk-table__bool">
            <span>위험 : True</span>
            <span>정상 : False</span>
          </div>
          <div v-else-if="row.original.judgeType === 'BOOL_INV'" class="sensor-bulk-table__bool">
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
              (value) =>
                updateField(row.original, 'hysteresisDurationMs', secondsToMs(String(value)))
            "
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
            @update:model-value="
              (checked) => updateField(row.original, 'isHysteresisUsed', checked)
            "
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
    </ContentSection>

    <ThresholdSettingsModal
      v-model="isThresholdModalOpen"
      :row="selectedRow"
      :saving="thresholdSaving"
      @apply="applyThresholdSettings"
      @update:model-value="handleThresholdModalVisibility"
    />
  </ContentSurface>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

import {
  createSensorBulk,
  deleteSensorBulk,
  exportSensorBulkExcel,
  getSensorBulkList,
  importSensorBulkExcel,
  type SensorBulkRequest,
  type SensorBulkResponse,
  syncSensorBulksToSensors,
  updateSensorBulk,
} from '@/apis/sensors/sensorBulkApi'
import { AppButton, AppInput, AppSelect, AppSwitch, Icon } from '@/components/app'
import { ContentSection, ContentSurface } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useMapNodeTreeOptions } from '@/composables/useMapNodeTreeOptions'
import { callApi } from '@/utils/api/callApi'
import { optionalNumber, optionalText, toInputText } from '@/utils/convert'
import { formatDateTime } from '@/utils/date'
import { feedback } from '@/utils/feedback'
import { saveBlob } from '@/utils/file'

import {
  isAnalogJudgeType,
  isDigitalJudgeType,
  msToSeconds,
  secondsToMs,
} from '../threshold/sensorJudgeType'
import ThresholdSettingsModal from '../threshold/ThresholdSettingsModal.vue'
import { useThresholdSettings } from '../threshold/useThresholdSettings'
import type { SensorBulkFilters } from './SensorBulkFilter.vue'

interface SensorBulkRow extends AppTableEditableRow {
  sublineId: number | undefined
  sublineName: string
  unitName: string
  diagTypeCode: string
  nameKo: string
  nameEn: string
  sortOrder: string
  unitCode: string
  typeAttribute: string
  judgeType: string
  thresholdWarningMin: string
  thresholdWarningMax: string
  thresholdNormalMin: string
  thresholdNormalMax: string
  thresholdAlertMin: string
  thresholdAlertMax: string
  isAlarmTarget: boolean
  supportsTimeSeriesPlot: boolean
  createdAt: string
  createdBy: string
  updatedAt: string
  updatedByName: string
  tagName: string
  description: string
  secondaryAttribute: string
  isHysteresisUsed: boolean
  hysteresisCount: string
  hysteresisDurationMs: string
  isUse: boolean
}

const props = defineProps<{
  appliedFilters: SensorBulkFilters
}>()

const tableRef = useTemplateRef<AppTableRef<SensorBulkRow>>('tableRef')
const excelFileInputRef = useTemplateRef<HTMLInputElement>('excelFileInputRef')
const isExcelTemplateDownloading = ref(false)
const isExcelUploading = ref(false)

const { diagTypeOptions, getLabel: diagTypeLabel } = useDiagDataTypeOptions()
const { nodeOptions, descendantOptions } = useMapNodeTreeOptions({
  includeEquipment: true,
  hasEquipment: true,
})
const sublineOptions = computed(() =>
  nodeOptions('SUBLINE').map((option) => ({ ...option, value: Number(option.value) })),
)
// 설비(서브라인) id → 메인라인 이름
const mainlineNameBySublineId = computed(
  () =>
    new Map(
      nodeOptions('MAINLINE').flatMap((mainline) =>
        nodeOptions('SUBLINE', Number(mainline.value)).map((subline): [number, string] => [
          Number(subline.value),
          mainline.label,
        ]),
      ),
    ),
)

function getMainlineName(sublineId: number | undefined): string {
  return sublineId == null ? '' : (mainlineNameBySublineId.value.get(sublineId) ?? '')
}

const { getLabel: unitLabel } = useCodeOptions('MEASURE_UNIT')
const { options: judgeTypeOptions, getLabel: judgeTypeLabel } = useCodeOptions('SENSOR_JUDGE_TYPE')

const columns: AppTableColumn<SensorBulkRow>[] = [
  // { accessorKey: 'No', header: 'No', width: 150, enableSorting: false },
  // 메인라인은 응답에 없어 선택한 설비의 상위 노드에서 이름을 찾는다. 설비를 바꾸면 함께 바뀐다(직접 편집 없음).
  { id: 'mainlineName', header: '메인라인', width: 130, enableSorting: false },
  { accessorKey: 'sublineName', header: '설비', width: 150, enableSorting: false },
  { accessorKey: 'unitName', header: '유닛', width: 100, enableSorting: false },
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 110 },
  { accessorKey: 'tagName', header: '태그 코드', width: 180 },
  { accessorKey: 'nameKo', header: '태그명', width: 150 },
  { accessorKey: 'unitCode', header: '단위', width: 90 },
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
  { id: 'isAlarmTarget', accessorKey: 'isAlarmTarget', header: '태그 알람', width: 96 },
  { id: 'isHysteresisUsed', accessorKey: 'isHysteresisUsed', header: '히스테리시스', width: 110 },
  { id: 'isUse', accessorKey: 'isUse', header: '사용 여부', width: 96 },
  { accessorKey: 'updatedAt', header: '수정일', width: 150 },
  { accessorKey: 'updatedByName', header: '수정자', width: 100 },
]

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<SensorBulkRow>(async ({ page, pageSize, sort }) => {
    const result = await callApi(
      () =>
        getSensorBulkList({
          page: page - 1,
          size: pageSize,
          sort: sort ?? ['sortOrder,desc', 'id,desc'],
          diagTypeCode: props.appliedFilters.diagTypeCode || undefined,
          mainlineId: props.appliedFilters.mainLine
            ? Number(props.appliedFilters.mainLine)
            : undefined,
          sublineId: props.appliedFilters.subLine
            ? Number(props.appliedFilters.subLine)
            : undefined,
          unitId: props.appliedFilters.unitId ? Number(props.appliedFilters.unitId) : undefined,
          nameKo: props.appliedFilters.nameKo || undefined,
        }),
      {
        errorToast: { text: '센서벌크 목록을 불러오지 못했습니다.' },
      },
    )
    if (!result) return
    return { data: result.data.map(mapResponseToRow), total: result.total }
  })

function mapResponseToRow(item: SensorBulkResponse): SensorBulkRow {
  return {
    id: item.id ?? 0,
    sublineId: item.sublineId,
    sublineName: item.sublineName ?? '',
    unitName: item.unitName ?? '',
    diagTypeCode: item.diagTypeCode ?? '',
    nameKo: item.nameKo ?? '',
    nameEn: item.nameEn ?? '',
    sortOrder: toInputText(item.sortOrder),
    unitCode: item.unitCode ?? '',
    typeAttribute: item.typeAttribute ?? '',
    judgeType: item.judgeType ?? '',
    thresholdWarningMin: toInputText(item.thresholdWarningMin),
    thresholdWarningMax: toInputText(item.thresholdWarningMax),
    thresholdNormalMin: toInputText(item.thresholdNormalMin),
    thresholdNormalMax: toInputText(item.thresholdNormalMax),
    thresholdAlertMin: toInputText(item.thresholdAlertMin),
    thresholdAlertMax: toInputText(item.thresholdAlertMax),
    isAlarmTarget: item.isAlarmTarget ?? false,
    supportsTimeSeriesPlot: item.supportsTimeSeriesPlot ?? false,
    createdAt: formatDateTime(item.createdAt),
    createdBy: item.createdByName ?? item.createdBy ?? '',
    updatedAt: formatDateTime(item.updatedAt),
    updatedByName: item.updatedByName ?? item.updatedBy ?? '',
    tagName: item.tagName ?? '',
    description: item.description ?? '',
    secondaryAttribute: item.secondaryAttribute ?? '',
    isHysteresisUsed: item.isHysteresisUsed ?? false,
    hysteresisCount: toInputText(item.hysteresisCount),
    hysteresisDurationMs: toInputText(item.hysteresisDurationMs),
    isUse: item.isUse ?? true,
  }
}

const {
  hasCheckedRows,
  isEditing,
  updateField,
  addRow,
  deleteCheckedRows,
  saveCheckedRows,
  hasFieldError,
} = useAppTableEditing<SensorBulkRow>({
  tableRef,
  rows,
  total,
  refresh,
  createRow: () => mapResponseToRow({}),
})

function changeSubline(row: SensorBulkRow, value: string | number | null | undefined): void {
  const sublineId = value == null || value === '' ? undefined : Number(value)
  if (row.sublineId !== sublineId) updateField(row, 'unitName', '')
  updateField(row, 'sublineId', sublineId)
  updateField(
    row,
    'sublineName',
    sublineOptions.value.find((option) => option.value === sublineId)?.label ?? '',
  )
}

function getUnitOptions(row: SensorBulkRow) {
  if (row.sublineId == null) return []

  // 요청은 유닛 ID가 아닌 이름을 받으므로 같은 서브라인의 동일 이름은 한 번만 표시한다.
  const unitNames = new Set(descendantOptions('UNIT', row.sublineId).map((option) => option.label))
  return [...unitNames].map((name) => ({ label: name, value: name }))
}

function toSensorBulkRequest(row: SensorBulkRow): SensorBulkRequest {
  return {
    sublineId: row.sublineId,
    unitName: optionalText(row.unitName),
    tagName: optionalText(row.tagName),
    nameKo: row.nameKo.trim(),
    nameEn: optionalText(row.nameEn),
    description: optionalText(row.description),
    sortOrder: optionalNumber(row.sortOrder),
    isAlarmTarget: row.isAlarmTarget,
    diagTypeCode: optionalText(row.diagTypeCode),
    typeAttribute: optionalText(row.typeAttribute),
    // 탭 분류는 화면에서 뺐지만(APHM-162) 저장 시 기존 값을 그대로 보내 지워지지 않게 한다.
    secondaryAttribute: optionalText(row.secondaryAttribute),
    unitCode: optionalText(row.unitCode),
    supportsTimeSeriesPlot: row.supportsTimeSeriesPlot,
    judgeType: optionalText(row.judgeType),
    isHysteresisUsed: row.isHysteresisUsed,
    thresholdNormalMin: optionalNumber(row.thresholdNormalMin),
    thresholdNormalMax: optionalNumber(row.thresholdNormalMax),
    thresholdWarningMin: optionalNumber(row.thresholdWarningMin),
    thresholdWarningMax: optionalNumber(row.thresholdWarningMax),
    thresholdAlertMin: optionalNumber(row.thresholdAlertMin),
    thresholdAlertMax: optionalNumber(row.thresholdAlertMax),
    hysteresisCount: optionalNumber(row.hysteresisCount),
    hysteresisDurationMs: optionalNumber(row.hysteresisDurationMs),
    isUse: row.isUse,
  }
}

async function handleDelete(): Promise<void> {
  await deleteCheckedRows({
    request: (ids) => deleteSensorBulk(ids),
  })
}

async function handleSave(): Promise<void> {
  await saveCheckedRows({
    requiredFields: ['nameKo', 'sublineId', 'unitName'],
    toPayload: (row) => toSensorBulkRequest(row),
    create: (payload) => createSensorBulk(payload),
    update: (id, payload) => updateSensorBulk(id, payload),
  })
}

// 체크된(영속) 행을 센서로 동기화한다.
async function handleSync(): Promise<void> {
  const ids = (tableRef.value?.getCheckedRows() ?? []).map((row) => row.id).filter((id) => id > 0)
  if (!ids.length) return

  const confirmed = await feedback.confirm({
    title: '동기화',
    message: '선택한 항목을 센서로 동기화하시겠습니까?',
  })
  if (!confirmed) return

  const synced = await callApi(
    async () => {
      await syncSensorBulksToSensors(ids)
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

async function handleExcelTemplateDownload(): Promise<void> {
  isExcelTemplateDownloading.value = true

  try {
    const blob = await callApi(() => exportSensorBulkExcel({ template: false }), {
      errorToast: { text: '엑셀 양식 다운로드에 실패했습니다.' },
    })
    if (!blob) return

    saveBlob(blob, '센서벌크_업로드_양식.xlsx')
  } finally {
    isExcelTemplateDownloading.value = false
  }
}

function openExcelFilePicker(): void {
  excelFileInputRef.value?.click()
}

async function handleExcelFileChange(): Promise<void> {
  const input = excelFileInputRef.value
  const file = input?.files?.[0]
  if (!input || !file) return

  const confirmed = await feedback.confirm({
    title: '엑셀 업로드',
    message: '동일한 태그 코드는 수정되고, 없는 태그 코드는 추가됩니다. 업로드하시겠습니까?',
  })
  if (!confirmed) {
    input.value = ''
    return
  }

  isExcelUploading.value = true

  try {
    const imported = await callApi(
      async () => {
        await importSensorBulkExcel(file)
        return true
      },
      {
        successToast: { text: '엑셀 업로드가 완료되었습니다.' },
        errorToast: { text: '엑셀 업로드에 실패했습니다.' },
      },
    )
    if (!imported) return

    await refresh()
  } finally {
    input.value = ''
    isExcelUploading.value = false
  }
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
} = useThresholdSettings<SensorBulkRow, SensorBulkRequest>({
  setField: (row, field, value) => updateField(row, field, value),
  refresh,
  toPayload: toSensorBulkRequest,
  create: createSensorBulk,
  update: updateSensorBulk,
  // 추가/수정 중인 행은 임계치를 즉시 저장하지 않고 행 저장 시 함께 보낸다.
  isRowPending: (row) => isEditing(row) || row.status === 'added' || row.status === 'edited',
})

// 판정 타입이 바뀌면 새 타입에 맞지 않는 지속 필드를 비운다 (둘 중 하나만 유지).
function changeJudgeType(row: SensorBulkRow, value: string | number | null | undefined): void {
  updateJudgeType(row, value)
  if (!isAnalogJudgeType(row.judgeType) && row.hysteresisCount) {
    updateField(row, 'hysteresisCount', '')
  }
  if (!isDigitalJudgeType(row.judgeType) && row.hysteresisDurationMs) {
    updateField(row, 'hysteresisDurationMs', '')
  }
}
</script>

<style scoped lang="scss">
.sensor-bulk-table {
  height: 100%;

  &__file-input {
    display: none;
  }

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
