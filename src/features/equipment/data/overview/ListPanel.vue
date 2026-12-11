<template>
  <ContentSection title="설비진단 목록" class="list-panel">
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
      :selected-row-ids="selectedRowId != null ? [selectedRowId] : []"
      row-clickable
      empty-text="조회할 항목을 선택하세요"
      @row-click="emit('select', $event)"
    >
      <template #cell-diagTypeCode="{ row }">
        {{ getDiagDataTypeLabel(row.original.diagTypeCode) }}
      </template>
      <template #cell-dataTypeCode="{ row }">
        {{ getDiagDataTypeLabel(row.original.dataTypeCode) }}
      </template>
      <template #cell-alarmLevel="{ row }">
        <AppChip
          v-if="row.original.alarmLevel"
          :variant="normalizeHealthStatus(row.original.alarmLevel)"
          :label="getStatusLabel(row.original.alarmLevel)"
        />
      </template>
      <template #cell-isAlarmActive="{ row }">
        <AppSwitch
          :model-value="row.original.isAlarmActive"
          :disabled="!isAdmin"
          aria-label="알람 여부"
          @update:model-value="(value) => handleAlarmToggle(row.original, value)"
        />
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'

import {
  type EquipmentDataResponse,
  getEquipmentDataList,
  updateEquipmentDataAlarmActive,
} from '@/apis/equipments/equipmentDataApi'
import { AppChip, AppSwitch } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { useAuthStore } from '@/stores/auth'
import { callApi } from '@/utils/api/callApi'
import { toFilterIds, toFilterValues } from '@/utils/convert'
import { feedback } from '@/utils/feedback'

import type { EquipmentDataFilterKey, EquipmentDataRow } from '../types'

const props = defineProps<{
  appliedFilters: Record<EquipmentDataFilterKey, string>
  selectedRowId?: number
  // 진입 시 자동 선택할 센서 ID (alarm-history 등에서 넘어올 때)
  autoSelectSensorId?: number
}>()

const emit = defineEmits<{
  select: [row: EquipmentDataRow]
}>()

// 알람여부 토글은 ADMIN 만 가능
const { isAdmin } = storeToRefs(useAuthStore())

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
// 진단타입/데이터타입 코드 → 명칭 (트리 기준)
const { getLabel: getDiagDataTypeLabel } = useDiagDataTypeOptions()
const { localizedName, localizedNameField } = useLocalizedName()

// 행 필드명은 백엔드 EquipmentDataResponse 필드명과 맞춰 두어 accessorKey가 곧 정렬 필드가 된다.
// 표시용 파생 컬럼(설비명/데이터)만 sortField로 정렬 필드를 따로 지정한다.
const columns = computed<AppTableColumn<EquipmentDataRow>[]>(() => [
  { accessorKey: 'shopName', header: '샵', width: 96 },
  { accessorKey: 'mainlineName', header: '메인라인', width: 128 },
  { accessorKey: 'sublineName', header: '설비', width: 128 },
  { accessorKey: 'stationName', header: '호기', width: 160 },
  { accessorKey: 'equipmentCode', header: '설비코드', width: 128 },
  {
    accessorKey: 'equipmentName',
    header: '설비명',
    width: 200,
    sortField: localizedNameField('equipmentName'),
  },
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 128 },
  { accessorKey: 'dataTypeCode', header: '데이터 타입', width: 128 },
  // 데이터는 백엔드에 sensorNameEn이 없어 항상 한글명으로 표시·정렬한다.
  // (백엔드에 sensorNameEn 추가되면 localizedNameField('sensorName')으로 바꾼다)
  { accessorKey: 'sensorName', header: '데이터', width: 140, sortField: 'sensorNameKo' },
  { accessorKey: 'alarmLevel', header: '알람 레벨', width: 96 },
  { accessorKey: 'isAlarmActive', header: '알람 여부', width: 120 },
  { accessorKey: 'alarmCount', header: '알람건수', width: 120 },
])

const { rows, total, loading, error, page, pageSize, sort } = useAppTableData<EquipmentDataRow>(
  async ({ page: currentPage, pageSize: currentPageSize, sort }) => {
    const f = props.appliedFilters
    const result = await callApi(
      () =>
        getEquipmentDataList({
          page: currentPage - 1,
          size: currentPageSize,
          sort,
          shopIds: toFilterIds(f.shop),
          mainlineIds: toFilterIds(f.mainLine),
          sublineIds: toFilterIds(f.subLine),
          stationIds: toFilterIds(f.station),
          equipmentIds: toFilterIds(f.equipmentId),
          diagTypeCodes: toFilterValues(f.diagnosisType),
          sensorTypeCodes: toFilterValues(f.dataType),
          alarmLevels: toFilterValues(f.alarmLevel),
        }),
      { errorToast: { text: '설비 데이터 목록을 불러오지 못했습니다.' } },
    )
    if (!result) return

    return {
      data: result.data.map(mapResponseToRow),
      total: result.total,
    }
  },
)

// 진입 시 autoSelectSensorId 행이 로드되면 1회 자동 선택한다.
const autoSelected = ref(false)
watch(
  rows,
  (list) => {
    if (autoSelected.value || props.autoSelectSensorId == null) return
    const target = list.find((row) => row.id === props.autoSelectSensorId)
    if (target) {
      autoSelected.value = true
      emit('select', target)
    }
  },
  { immediate: true },
)

function mapResponseToRow(item: EquipmentDataResponse): EquipmentDataRow {
  // EquipmentDataResponse.id 는 센서 ID 다 (행 키 = 센서 기준).
  const sensorId = item.id ?? 0

  return {
    id: sensorId,
    sensorId,
    equipmentId: item.equipmentId ?? 0,
    stationNodeId: item.stationNodeId,
    nodeType: item.nodeType ?? 0,
    shopName: item.shopName ?? '',
    mainlineName: item.mainlineName ?? '',
    sublineName: item.sublineName ?? '',
    stationName: item.stationName ?? '',
    equipmentCode: item.equipmentCode ?? '',
    equipmentName: localizedName({ nameKo: item.equipmentNameKo, nameEn: item.equipmentNameEn }),
    diagTypeCode: item.diagTypeCode ?? '',
    dataTypeCode: item.dataTypeCode ?? '',
    // TODO: 백엔드 sensorNameEn 추가 후 nameEn 전달 (현재 En 키 없음 → 한글로 fallback)
    sensorName: localizedName({ nameKo: item.sensorNameKo }),
    alarmLevel: item.alarmLevel ?? '',
    alarmCount: item.alarmCount ?? 0,
    isAlarmActive: item.isAlarmActive ?? false,
  }
}

async function handleAlarmToggle(row: EquipmentDataRow, value: boolean): Promise<void> {
  if (!value) {
    const ok = await feedback.confirm({
      title: '알람 OFF',
      message:
        '알람 OFF시 임시 비활성화되어 알람이 발생하지 않습니다. 태그 상태 또한 변경되지 않습니다.',
    })
    if (!ok) return
  }

  await applyAlarmActive(row, value)
}

async function applyAlarmActive(row: EquipmentDataRow, isActive: boolean): Promise<void> {
  const ok = await callApi(
    () => updateEquipmentDataAlarmActive(row.sensorId, isActive).then(() => true),
    {
      successToast: { text: isActive ? '알람을 활성화했습니다.' : '알람을 비활성화했습니다.' },
      errorToast: { text: '알람 설정 변경에 실패했습니다.' },
    },
  )
  if (ok) row.isAlarmActive = isActive
}
</script>

<style scoped lang="scss">
.list-panel {
  flex: 1 1 0;
  min-height: 0;
}
</style>
