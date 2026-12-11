<template>
  <PageHeaderContent v-if="isActive">
    <BulkEditFilter
      :filters="filters"
      :sensor-bulk-options="sensorBulkOptions"
      @update-filter="updateFilter"
      @search="handleSearch"
    />
  </PageHeaderContent>

  <HistoryListPanel
    title="벌크의 센서 변경 이력"
    :columns="columns"
    :fetcher="fetchRows"
    :filter-chips="customChips"
    @remove-filter="removeFilter"
  >
    <template #empty>
      <Typography variant="body-md-r" color="var(--color-neutral-gray-500)">
        {{ appliedFilters.sensorBulkId ? '데이터가 없습니다.' : '센서벌크를 선택하세요.' }}
      </Typography>
    </template>
  </HistoryListPanel>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, ref } from 'vue'

import {
  getSensorBulkHistoryList,
  getSensorBulkList,
  type SensorBulkHistoryResponse,
  type SensorBulkResponse,
} from '@/apis/sensors/sensorBulkApi'
import { Typography } from '@/components/app'
import { PageHeaderContent } from '@/components/common/layout'
import { type AppTableColumn } from '@/components/data-table'
import { type SearchFilterChip, useSearchFilter } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds } from '@/utils/date'

import HistoryListPanel from '../HistoryListPanel.vue'
import { historyActiveTabKey } from '../types'
import BulkEditFilter from './BulkEditFilter.vue'

interface BulkEditRow {
  id: number
  historyType: string
  tagName: string
  tagNameKo: string
  tagNameEn: string
  description: string
  unitCode: string
  typeAttribute: string
  subAttribute: string
  judgmentType: string
  normalMin: string
  normalMax: string
  warningMin: string
  warningMax: string
  alarmMin: string
  alarmMax: string
  supportTimeSeriesPlot: string
  alarmEnabled: string
  modifierId: string
  modifierName: string
  modifiedAt: string
}

const activeTab = inject(historyActiveTabKey)
const isActive = computed(() => activeTab?.value === 'bulk-edit')

const { filters, appliedFilters, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<'sensorBulkId'>({
    fields: [{ key: 'sensorBulkId', label: '센서벌크' }],
  })

// 필터에 띄울 센서벌크 목록 + chip 라벨 lookup용
// TODO: /sensor-bulks/all 엔드포인트 추가되면 교체. 현재는 500개까지만 노출.
const sensorBulkList = ref<SensorBulkResponse[]>([])
const sensorBulkOptions = computed(() =>
  sensorBulkList.value.map((bulk) => ({
    label: bulkLabel(bulk),
    value: String(bulk.id ?? ''),
  })),
)

onMounted(async () => {
  const result = await callApi(() => getSensorBulkList({ page: 0, size: 500 }), {
    errorToast: { text: '센서벌크 목록을 불러오지 못했습니다.' },
  })
  if (!result) return
  sensorBulkList.value = result.data
})

const customChips = computed<SearchFilterChip[]>(() => {
  if (!appliedFilters.sensorBulkId) return []
  const bulk = sensorBulkList.value.find((item) => String(item.id) === appliedFilters.sensorBulkId)
  return [{ key: 'sensorBulkId', label: bulk ? bulkLabel(bulk) : appliedFilters.sensorBulkId }]
})

const columns: AppTableColumn<BulkEditRow>[] = [
  { accessorKey: 'historyType', header: '이력타입' },
  { accessorKey: 'tagName', header: '태그명' },
  { accessorKey: 'tagNameKo', header: '태그(한글)명' },
  { accessorKey: 'tagNameEn', header: '태그(영문)명' },
  { accessorKey: 'description', header: '설명' },
  { accessorKey: 'unitCode', header: '단위코드' },
  { accessorKey: 'typeAttribute', header: '타입 속성' },
  { accessorKey: 'subAttribute', header: '보조속성' },
  { accessorKey: 'judgmentType', header: '판정타입' },
  { accessorKey: 'normalMin', header: '정상 최소임계값' },
  { accessorKey: 'normalMax', header: '정상 최대임계값' },
  { accessorKey: 'warningMin', header: '경고 최소임계값' },
  { accessorKey: 'warningMax', header: '경고 최대임계값' },
  { accessorKey: 'alarmMin', header: '알람 최소임계값' },
  { accessorKey: 'alarmMax', header: '알람 최대임계값' },
  { accessorKey: 'supportTimeSeriesPlot', header: '시계열 플롯 지원여부' },
  { accessorKey: 'alarmEnabled', header: '알람사용여부' },
  { accessorKey: 'modifierId', header: '수정자' },
  { accessorKey: 'modifierName', header: '수정자명' },
  { accessorKey: 'modifiedAt', header: '수정일시' },
]

function bulkLabel(bulk: SensorBulkResponse): string {
  return bulk.nameKo ?? bulk.tagName ?? bulk.nameEn ?? `벌크 ${bulk.id}`
}

function toNumberString(value?: number): string {
  return value === undefined ? '' : String(value)
}

function toBooleanLabel(value: boolean | undefined, on: string, off: string): string {
  if (value === undefined) return ''
  return value ? on : off
}

function mapResponseToRow(item: SensorBulkHistoryResponse): BulkEditRow {
  return {
    id: item.id ?? 0,
    historyType: item.historyType ?? '',
    tagName: item.tagName ?? '',
    tagNameKo: item.nameKo ?? '',
    tagNameEn: item.nameEn ?? '',
    description: item.description ?? '',
    unitCode: item.unitCode ?? '',
    typeAttribute: item.typeAttribute ?? '',
    subAttribute: item.secondaryAttribute ?? '',
    judgmentType: item.judgeType ?? '',
    normalMin: toNumberString(item.thresholdNormalMin),
    normalMax: toNumberString(item.thresholdNormalMax),
    warningMin: toNumberString(item.thresholdWarningMin),
    warningMax: toNumberString(item.thresholdWarningMax),
    alarmMin: toNumberString(item.thresholdAlertMin),
    alarmMax: toNumberString(item.thresholdAlertMax),
    supportTimeSeriesPlot: toBooleanLabel(item.supportsTimeSeriesPlot, '지원', '미지원'),
    alarmEnabled: toBooleanLabel(item.isAlarmTarget, '사용', '미사용'),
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
}): Promise<{ data: BulkEditRow[]; total: number } | undefined> {
  const bulkIdNum = Number(appliedFilters.sensorBulkId)
  if (!appliedFilters.sensorBulkId || Number.isNaN(bulkIdNum)) {
    return { data: [], total: 0 }
  }

  const result = await callApi(
    () => getSensorBulkHistoryList(bulkIdNum, { page: page - 1, size: pageSize }),
    { errorToast: { text: '벌크 수정 이력을 불러오지 못했습니다.' } },
  )
  if (!result) return
  return { data: result.data.map(mapResponseToRow), total: result.total }
}
</script>
