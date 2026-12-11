<template>
  <AppModal
    :model-value="modelValue"
    title="태그 추가"
    :width="1400"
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
              태그 목록
            </Typography>
            <span class="sensor-bulk-import-modal__dot" aria-hidden="true" />
            <Typography
              as="span"
              variant="label-lg-m"
              color="var(--color-system-info-500)"
              line-height="1"
            >
              {{ diagTypeCode ? diagDataTypeLabel(diagTypeCode) : '-' }}
            </Typography>
          </div>
        </template>

        <AppTable
          v-model:checked-row-ids="checkedRowIds"
          :columns="columns"
          :data="rows"
          :total="total"
          :loading="loading"
          selectable
          row-clickable
          hide-footer
          :get-row-id="(row) => row.id ?? 0"
          :get-row-selection-label="(row) => `${row.nameKo || '센서벌크'} 선택`"
          empty-text="가져올 센서벌크가 없습니다."
          @row-click="toggleRow"
        >
          <!-- 센서벌크 테이블과 동일한 컬럼(읽기 전용). 수정일/수정자/토글은 제외 -->
          <template #cell-diagTypeCode="{ row }">
            {{ diagDataTypeLabel(row.original.diagTypeCode ?? '') }}
          </template>

          <template #cell-unitCode="{ row }">
            {{ unitLabel(row.original.unitCode) }}
          </template>

          <template #cell-secondaryAttribute="{ row }">
            {{ tagTapTypeLabel(row.original.secondaryAttribute ?? '') }}
          </template>

          <template #cell-judgeType="{ row }">
            {{ judgeTypeLabel(row.original.judgeType) }}
          </template>

          <!-- BOOL/BOOL_INV 행은 임계치 6칸 병합 셀에 True/False 표시, 그 외엔 경고 최소 값 -->
          <template #cell-thresholdWarningMin="{ row }">
            <template v-if="row.original.judgeType === 'BOOL'">위험 : True / 정상 : False</template>
            <template v-else-if="row.original.judgeType === 'BOOL_INV'">
              위험 : False / 정상 : True
            </template>
            <template v-else>{{ row.original.thresholdWarningMin }}</template>
          </template>

          <template #cell-hysteresisCount="{ row }">
            {{ isAnalogJudgeType(row.original.judgeType) ? row.original.hysteresisCount : '' }}
          </template>

          <template #cell-hysteresisDurationSec="{ row }">
            {{
              isDigitalJudgeType(row.original.judgeType) &&
              row.original.hysteresisDurationMs != null
                ? row.original.hysteresisDurationMs / 1000
                : ''
            }}
          </template>
        </AppTable>
      </ContentSection>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import { createSensor, type SensorRequest } from '@/apis/sensors/sensorApi'
import { getSensorBulkList, type SensorBulkResponse } from '@/apis/sensors/sensorBulkApi'
import { AppModal, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import type { DataTableRowId } from '@/components/data-table/utils'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import {
  isAnalogJudgeType,
  isDigitalJudgeType,
} from '@/features/admin/sensor-bulk/threshold/sensorJudgeType'
import { callApi } from '@/utils/api/callApi'

const props = defineProps<{
  modelValue: boolean
  equipmentId?: number
  equipmentDiagId?: number
  diagTypeCode?: string
  typeAttribute?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  synced: []
}>()

const checkedRowIds = ref<DataTableRowId[]>([])
const saving = ref(false)

const { getLabel: diagDataTypeLabel } = useDiagDataTypeOptions()
const { getLabel: unitLabel } = useCodeOptions('MEASURE_UNIT')
const { getLabel: judgeTypeLabel } = useCodeOptions('SENSOR_JUDGE_TYPE')
const { getLabel: tagTapTypeLabel } = useCodeOptions('TAG_TAP_TYPE')

// True/False 판정타입(임계치 6칸 대신 텍스트로 표시)
function isBoolJudge(judgeType: string | undefined): boolean {
  return judgeType === 'BOOL' || judgeType === 'BOOL_INV'
}

// 조회 전용 모달이라 응답(SensorBulkResponse)을 그대로 바인딩하고 컬럼 accessorKey를 응답 키에 맞춘다.
// 컬럼 구성은 센서벌크 테이블과 동일하게 맞추되, 수정일/수정자/토글(태그알람·히스테리시스·사용여부)은 제외.
const columns: AppTableColumn<SensorBulkResponse>[] = [
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 110 },
  { accessorKey: 'tagName', header: '태그 코드', width: 180 },
  { accessorKey: 'nameKo', header: '태그명', width: 150 },
  { accessorKey: 'unitCode', header: '단위', width: 90 },
  { accessorKey: 'secondaryAttribute', header: '탭 분류', width: 140 },
  { accessorKey: 'judgeType', header: '판정 타입', width: 140 },
  // BOOL/BOOL_INV 행은 임계치 6칸을 첫 칸으로 병합해 True/False 텍스트를 표시(나머지 5칸 colSpan 0)
  {
    accessorKey: 'thresholdWarningMin',
    header: '경고 최소',
    width: 92,
    getCellColSpan: ({ row }) => (isBoolJudge(row.judgeType) ? 6 : 1),
  },
  {
    accessorKey: 'thresholdWarningMax',
    header: '경고 최대',
    width: 92,
    getCellColSpan: ({ row }) => (isBoolJudge(row.judgeType) ? 0 : 1),
  },
  {
    accessorKey: 'thresholdNormalMin',
    header: '정상 최소',
    width: 92,
    getCellColSpan: ({ row }) => (isBoolJudge(row.judgeType) ? 0 : 1),
  },
  {
    accessorKey: 'thresholdNormalMax',
    header: '정상 최대',
    width: 92,
    getCellColSpan: ({ row }) => (isBoolJudge(row.judgeType) ? 0 : 1),
  },
  {
    accessorKey: 'thresholdAlertMin',
    header: '위험 최소',
    width: 92,
    getCellColSpan: ({ row }) => (isBoolJudge(row.judgeType) ? 0 : 1),
  },
  {
    accessorKey: 'thresholdAlertMax',
    header: '위험 최대',
    width: 92,
    getCellColSpan: ({ row }) => (isBoolJudge(row.judgeType) ? 0 : 1),
  },
  { accessorKey: 'hysteresisCount', header: '지속 횟수', width: 90 },
  {
    id: 'hysteresisDurationSec',
    accessorKey: 'hysteresisDurationMs',
    header: '지속 시간(초)',
    width: 110,
  },
]

const { rows, total, loading, refresh } = useAppTableData<SensorBulkResponse>(
  async () => {
    if (!props.equipmentDiagId || !props.diagTypeCode) {
      return { data: [], total: 0 }
    }

    const result = await callApi(
      () =>
        getSensorBulkList({
          missingForDiagId: props.equipmentDiagId,
          size: 1000,
          sort: ['sortOrder,asc', 'id,asc'],
          diagTypeCode: props.diagTypeCode,
          typeAttribute: props.typeAttribute,
        }),
      {
        errorToast: { text: '센서벌크 목록을 불러오지 못했습니다.' },
      },
    )

    if (!result) return

    return { data: result.data, total: result.total }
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

// 행 클릭 시 해당 행 체크 토글 (체크박스 외 영역 클릭도 선택되도록)
// MEMO: AppTable 공통화할지 고민
function toggleRow(row: SensorBulkResponse): void {
  const id = row.id ?? 0
  checkedRowIds.value = checkedRowIds.value.includes(id)
    ? checkedRowIds.value.filter((rid) => rid !== id)
    : [...checkedRowIds.value, id]
}

// 선택한 벌크 1건을 현재 설비진단의 센서 생성 페이로드로 변환.
function toSensorRequest(bulk: SensorBulkResponse): SensorRequest {
  return {
    equipmentDiagId: props.equipmentDiagId,
    sensorBulkId: bulk.id,
    sortOrder: bulk.sortOrder,
    typeCode: bulk.typeCode,
    tagName: bulk.tagName,
    nameKo: bulk.nameKo ?? '',
    nameEn: bulk.nameEn,
    description: bulk.description,
    unitCode: bulk.unitCode,
    typeAttribute: bulk.typeAttribute,
    secondaryAttribute: bulk.secondaryAttribute,
    judgeType: bulk.judgeType,
    thresholdNormalMin: bulk.thresholdNormalMin,
    thresholdNormalMax: bulk.thresholdNormalMax,
    thresholdWarningMin: bulk.thresholdWarningMin,
    thresholdWarningMax: bulk.thresholdWarningMax,
    thresholdAlertMin: bulk.thresholdAlertMin,
    thresholdAlertMax: bulk.thresholdAlertMax,
    supportsTimeSeriesPlot: bulk.supportsTimeSeriesPlot,
    isAlarmTarget: bulk.isAlarmTarget,
    isHysteresisUsed: bulk.isHysteresisUsed,
    hysteresisCount: bulk.hysteresisCount,
    hysteresisDurationMs: bulk.hysteresisDurationMs,
    isUse: bulk.isUse,
  }
}

// 선택한 벌크들을 현재 설비진단의 센서로 추가
async function handleConfirm(): Promise<void> {
  if (!props.equipmentDiagId) return

  const checkedIds = new Set(checkedRowIds.value)
  const selectedBulks = rows.value.filter((bulk) => checkedIds.has(bulk.id ?? 0))

  if (!selectedBulks.length) return

  const created = await callApi(
    async () => {
      for (const bulk of selectedBulks) {
        await createSensor(toSensorRequest(bulk))
      }
      return true
    },
    {
      loading: saving,
      successToast: { text: '센서를 추가했습니다.' },
      errorToast: { text: '센서 추가에 실패했습니다.' },
    },
  )

  if (!created) return

  emit('synced')
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.sensor-bulk-import-modal {
  display: flex;
  flex-direction: column;
  height: min(600px, calc(100vh - 160px));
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
