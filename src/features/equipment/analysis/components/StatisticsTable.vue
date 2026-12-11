<template>
  <DataTable
    class="statistics-table"
    :columns="columns"
    :data="rows"
    :total="rows.length"
    :page="1"
    :page-size="rows.length || 1"
    :loading="loading"
    :highlighted-row-ids="highlightSensorId ? [highlightSensorId] : []"
    hide-footer
    fit-width
    auto-height
    empty-text="통계가 없습니다."
  >
    <template #cell-label="{ row }">
      <SeriesLabelCell :label="row.original.label" :color="row.original.color" />
    </template>

    <template #cell-equipmentName="{ row }">
      <SeriesLabelCell
        :label="row.original.equipmentName"
        :color="dotColumn === 'equipmentName' ? row.original.color : undefined"
      />
    </template>

    <template #cell-diagTypeName="{ row }">
      <SeriesLabelCell
        :label="row.original.diagTypeName"
        :color="dotColumn === 'diagTypeName' ? row.original.color : undefined"
      />
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { DataTable, type DataTableColumn } from '@/components/data-table'
import { formatDecimal } from '@/utils/number'

import type { AnalysisChartSeries } from '../composables/useAnalysisCharts'
import { seriesColor } from '../constants'
import SeriesLabelCell from './SeriesLabelCell.vue'

interface StatisticsRow {
  id: number
  color: string
  label: string
  equipmentName: string
  diagTypeName: string
  sensorName: string
  dataCount: string
  mean: string
  variance: string
  stddev: string
  median: string
  mode: string
  kurtosis: string
  skewness: string
  maxValue: string
  latestValue: string
}

const STATISTICS_COLUMNS: DataTableColumn<StatisticsRow>[] = [
  { accessorKey: 'dataCount', header: '수집포인트', enableSorting: false },
  { accessorKey: 'mean', header: '평균', enableSorting: false },
  { accessorKey: 'variance', header: '분산', enableSorting: false },
  { accessorKey: 'stddev', header: '표준편차', enableSorting: false },
  { accessorKey: 'median', header: '중앙값', enableSorting: false },
  { accessorKey: 'mode', header: '최빈값', enableSorting: false },
  { accessorKey: 'kurtosis', header: '첨도', enableSorting: false },
  { accessorKey: 'skewness', header: '왜도', enableSorting: false },
  { accessorKey: 'maxValue', header: '최대값', enableSorting: false },
  { accessorKey: 'latestValue', header: '최근값', enableSorting: false },
]

const props = defineProps<{
  series: AnalysisChartSeries[]
  // 설비를 여러 개 조회한 경우에만 설비 컬럼이 필요하다. (하나면 카드마다 같은 값이라 중복)
  showEquipment?: boolean
  // 기간비교 카드. 시리즈가 기간(A/B)이라 구분 컬럼이 달라진다.
  periodCompare?: boolean
  loading?: boolean
  // 다른 화면에서 이 데이터를 지정해 넘어온 경우 해당 행을 강조한다.
  highlightSensorId?: number
}>()

// 구분에 필요한 축만 앞에 붙인다.
// 시리즈가 하나면 헤더에 이미 다 적혀 있어 데이터명만 남기고, 색 dot 도 구분할 대상이 없어 빼놓는다.
// 색 dot 은 맨 앞 컬럼에 붙는다.
const dotColumn = computed<'equipmentName' | 'diagTypeName' | undefined>(() => {
  if (props.periodCompare || props.series.length <= 1) return undefined

  return props.showEquipment ? 'equipmentName' : 'diagTypeName'
})

const columns = computed<DataTableColumn<StatisticsRow>[]>(() => {
  // 기간비교는 기간이 구분축이라 설비·진단타입·데이터를 다 빼고 기간만 남긴다. (헤더에 이미 있다)
  if (props.periodCompare) {
    return [
      { accessorKey: 'label', header: '구분', width: 280, enableSorting: false },
      ...STATISTICS_COLUMNS,
    ]
  }

  if (props.series.length <= 1) {
    return [
      { accessorKey: 'sensorName', header: '데이터', enableSorting: false },
      ...STATISTICS_COLUMNS,
    ]
  }

  return [
    ...(props.showEquipment
      ? [{ accessorKey: 'equipmentName', header: '설비', width: 200, enableSorting: false }]
      : []),
    { accessorKey: 'diagTypeName', header: '진단타입', enableSorting: false },
    { accessorKey: 'sensorName', header: '데이터', enableSorting: false },
    ...STATISTICS_COLUMNS,
  ]
})

// 요약 통계는 센서당 1건이라 시리즈 수만큼 행이 나온다.
const rows = computed<StatisticsRow[]>(() =>
  props.series.flatMap((item, index) => {
    const summary = item.summary
    if (!summary) return []

    return [
      {
        // 기간비교는 같은 센서가 두 행이라 센서 ID 만으로는 행이 겹친다.
        id: props.periodCompare ? index : item.sensorId,
        color: seriesColor(index),
        label: item.label,
        equipmentName: item.equipmentName,
        diagTypeName: item.diagTypeName,
        sensorName: item.sensorName,
        dataCount: summary.dataCount === undefined ? '-' : String(summary.dataCount),
        mean: formatDecimal(summary.mean),
        variance: formatDecimal(summary.variance),
        stddev: formatDecimal(summary.stddev),
        median: formatDecimal(summary.median),
        mode: formatDecimal(summary.mode),
        kurtosis: formatDecimal(summary.kurtosis),
        skewness: formatDecimal(summary.skewness),
        maxValue: formatDecimal(summary.maxValue),
        latestValue: formatDecimal(summary.latestValue),
      },
    ]
  }),
)
</script>
