<template>
  <PageHeaderContent v-if="isActive">
    <SensorChangeFilter
      :filters="filters"
      :sensor-options="sensorOptions"
      @update-filter="updateFilter"
      @search="handleSearch"
    />
  </PageHeaderContent>

  <HistoryListPanel
    title="설비의 센서 변경 이력"
    :columns="columns"
    :fetcher="fetchRows"
    :filter-chips="customChips"
    @remove-filter="removeFilter"
  >
    <template #empty>
      <Typography variant="body-md-r" color="var(--color-neutral-gray-500)">
        {{ appliedFilters.sensorId ? '데이터가 없습니다.' : '센서를 선택하세요.' }}
      </Typography>
    </template>
  </HistoryListPanel>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, ref } from 'vue'

import {
  getSensorHistoryList,
  getSensorListAll,
  type SensorHistoryResponse,
  type SensorResponse,
} from '@/apis/sensors/sensorApi'
import { Typography } from '@/components/app'
import { PageHeaderContent } from '@/components/common/layout'
import { type AppTableColumn } from '@/components/data-table'
import { type SearchFilterChip, useSearchFilter } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds } from '@/utils/date'

import HistoryListPanel from '../HistoryListPanel.vue'
import { historyActiveTabKey } from '../types'
import SensorChangeFilter from './SensorChangeFilter.vue'

interface SensorChangeRow {
  id: number
  sensorId: string
  equipmentId: string
  equipmentDiagId: string
  sensorName: string
  unitCode: string
  level: string
  judgmentType: string
  threshold: string
  modifierId: string
  modifierName: string
  modifiedAt: string
}

const activeTab = inject(historyActiveTabKey)
const isActive = computed(() => activeTab?.value === 'sensor-change')

const { filters, appliedFilters, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<'sensorId'>({
    fields: [{ key: 'sensorId', label: '센서' }],
  })

// 필터에 띄울 센서 목록 + chip 라벨 lookup용
const sensorList = ref<SensorResponse[]>([])
const sensorOptions = computed(() =>
  sensorList.value.map((sensor) => ({
    label: sensorLabel(sensor),
    value: String(sensor.id ?? ''),
  })),
)

onMounted(async () => {
  const result = await callApi(() => getSensorListAll(), {
    errorToast: { text: '센서 목록을 불러오지 못했습니다.' },
  })
  if (!result) return
  sensorList.value = result
})

// chip 라벨을 ID 대신 센서명으로
const customChips = computed<SearchFilterChip[]>(() => {
  if (!appliedFilters.sensorId) return []
  const sensor = sensorList.value.find((item) => String(item.id) === appliedFilters.sensorId)
  return [{ key: 'sensorId', label: sensor ? sensorLabel(sensor) : appliedFilters.sensorId }]
})

const columns: AppTableColumn<SensorChangeRow>[] = [
  { accessorKey: 'sensorId', header: '센서아이디' },
  { accessorKey: 'equipmentId', header: '설비아이디' },
  { accessorKey: 'equipmentDiagId', header: '설비진단아이디' },
  { accessorKey: 'sensorName', header: '센서명' },
  { accessorKey: 'unitCode', header: '단위코드' },
  { accessorKey: 'level', header: '레벨' },
  { accessorKey: 'judgmentType', header: '판정타입' },
  { accessorKey: 'threshold', header: '임계값' },
  { accessorKey: 'modifierId', header: '수정자' },
  { accessorKey: 'modifierName', header: '수정자명' },
  { accessorKey: 'modifiedAt', header: '수정일시' },
]

function sensorLabel(sensor: SensorResponse): string {
  return sensor.nameKo ?? sensor.tagName ?? sensor.nameEn ?? `센서 ${sensor.id}`
}

function formatThreshold(item: SensorHistoryResponse): string {
  const min = item.thresholdNormalMin
  const max = item.thresholdNormalMax
  if (min === undefined && max === undefined) return ''
  return `${min ?? ''} ~ ${max ?? ''}`
}

function mapResponseToRow(item: SensorHistoryResponse): SensorChangeRow {
  return {
    id: item.id ?? 0,
    sensorId: item.sensorId !== undefined ? String(item.sensorId) : '',
    equipmentId: item.equipmentId !== undefined ? String(item.equipmentId) : '',
    equipmentDiagId: item.equipmentDiagId !== undefined ? String(item.equipmentDiagId) : '',
    sensorName: item.nameKo ?? item.tagName ?? '',
    unitCode: item.unitCode ?? '',
    // TODO: 컬럼 '레벨' 정의 확정되면 매핑 보강 — 우선 historyType(UPDATE/DELETE)으로
    level: item.historyType ?? '',
    judgmentType: item.judgeType ?? '',
    threshold: formatThreshold(item),
    modifierId: item.changedBy ?? '',
    modifierName: item.changedByName ?? '',
    modifiedAt: formatDateTimeWithSeconds(item.changedAt),
  }
}

async function fetchRows({
  page,
  pageSize,
}: {
  page: number
  pageSize: number
}): Promise<{ data: SensorChangeRow[]; total: number } | undefined> {
  const sensorIdNum = Number(appliedFilters.sensorId)
  if (!appliedFilters.sensorId || Number.isNaN(sensorIdNum)) {
    return { data: [], total: 0 }
  }

  const result = await callApi(
    () => getSensorHistoryList(sensorIdNum, { page: page - 1, size: pageSize }),
    { errorToast: { text: '센서 변경 이력을 불러오지 못했습니다.' } },
  )
  if (!result) return
  return { data: result.data.map(mapResponseToRow), total: result.total }
}
</script>
