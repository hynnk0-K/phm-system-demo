<template>
  <div class="sensor-series-panel">
    <div
      class="sensor-series-panel__chart"
      :style="chartHeight ? { flex: `0 0 ${chartHeight}px` } : undefined"
    >
      <AppSkeleton v-if="loading" variant="image" />
      <Chart v-else zoom :option="chartOption" @zoom-change="handleZoomChange" />
    </div>

    <!-- 차트를 확대하면 통계표가 그 구간 기준으로 바뀐다. 어떤 구간의 통계인지 표 위에 밝힌다. -->
    <div v-if="hasRangeSummary && series?.summary" class="sensor-series-panel__range">
      <Typography variant="label-sm-b" :color="rangeColor" nowrap>
        {{ selectedRange ? '선택 구간' : '전체 기간' }}
      </Typography>
      <Typography v-if="selectedRange" variant="label-sm-r" :color="rangeColor" nowrap>
        {{ selectedRange.label }}
      </Typography>
      <Typography
        v-if="selectedRange"
        variant="label-sm-r"
        color="var(--color-neutral-gray-500)"
        nowrap
      >
        · 차트 초기화(↺) 시 전체 기간
      </Typography>
    </div>

    <DataTable
      :columns="STATISTICS_COLUMNS"
      :data="statisticRows"
      :total="statisticRows.length"
      :page="1"
      :page-size="1"
      :loading="loading || rangeLoading"
      hide-footer
      fit-width
      auto-height
      empty-text="통계가 없습니다."
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import type { PlcSeriesResponse, SensorStatisticsSummaryResponse } from '@/apis/plcData/plcDataApi'
import { AppSkeleton, Typography } from '@/components/app'
import { Chart, type ChartOption, type ChartZoomRange } from '@/components/common/chart'
import { DataTable, type DataTableColumn } from '@/components/data-table'
import { formatDateTime } from '@/utils/date'
import { formatDecimal } from '@/utils/number'

/**
 * 센서 1개의 시계열 차트 + 기간 요약 통계표.
 * 설비 데이터 조회와 설비 데이터 다중조회가 같은 본문을 쓰므로 여기로 모았다.
 * 제목·액션은 화면마다 다르므로 이 컴포넌트가 갖지 않는다. (감싸는 쪽의 ContentSection이 담당)
 */

// 캔버스에 그려지므로 CSS 변수 대신 실제 색상값을 쓴다.
const VALUE_COLOR = '#1c63cd'
const MEAN_COLOR = '#01254a'
const MEDIAN_COLOR = '#f6b11b'

// 확대 구간을 바꾸는 동안(드래그·slider 이동)에는 조회하지 않고, 멈춘 뒤 이 시간이 지나면 조회한다.
const RANGE_QUERY_DELAY_MS = 300

// 차트 점 하나가 대표하는 시간. 구간 끝은 마지막 점 시각 + 이 시간까지 잡아 그 점의 데이터를 포함한다.
// raw는 점이 곧 측정 시각이라 1ms만 더한다.
const BUCKET_DURATION_MS: Record<string, number> = {
  raw: 1,
  '1m': 60_000,
  '10m': 600_000,
  '1h': 3_600_000,
  '1d': 86_400_000,
}

interface StatisticRow {
  id: number
  collectionPoint: string
  average: string
  variance: string
  standardDeviation: string
  median: string
  mode: string
  kurtosis: string
  skewness: string
  max: string
  latest: string
}

const STATISTICS_COLUMNS: DataTableColumn<StatisticRow>[] = [
  { accessorKey: 'collectionPoint', header: '수집포인트', enableSorting: false },
  { accessorKey: 'average', header: '평균', enableSorting: false },
  { accessorKey: 'variance', header: '분산', enableSorting: false },
  { accessorKey: 'standardDeviation', header: '표준편차', enableSorting: false },
  { accessorKey: 'median', header: '중앙값', enableSorting: false },
  { accessorKey: 'mode', header: '최빈값', enableSorting: false },
  { accessorKey: 'kurtosis', header: '첨도', enableSorting: false },
  { accessorKey: 'skewness', header: '왜도', enableSorting: false },
  { accessorKey: 'max', header: '최대값', enableSorting: false },
  { accessorKey: 'latest', header: '최근값', enableSorting: false },
]

const props = withDefaults(
  defineProps<{
    series?: PlcSeriesResponse
    /** 범례·툴팁에 쓸 데이터(태그)명. 응답에 이름이 없어 선택 정보에서 받는다. */
    valueLabel?: string
    loading?: boolean
    /** 차트 높이(px). 미지정이면 남는 높이를 채운다. */
    chartHeight?: number
    /** 측정 단위(예: A, ℃). y축 이름·툴팁·측정값과 같은 단위인 통계값에 붙인다. */
    unit?: string
    /**
     * 확대 구간(from~to, UTC ISO)의 요약 통계 조회. 주면 차트를 확대했을 때 통계표가 그 구간 기준으로 바뀐다.
     * 센서·집계 단위는 화면이 알고 있으므로 조회는 화면이 맡는다.
     */
    loadRangeSummary?: (range: {
      from: string
      to: string
    }) => Promise<SensorStatisticsSummaryResponse | undefined>
  }>(),
  {
    series: undefined,
    valueLabel: '측정값',
    loading: false,
    chartHeight: undefined,
    unit: undefined,
    loadRangeSummary: undefined,
  },
)

interface SelectedRange {
  from: string
  to: string
  label: string
}

const selectedRange = ref<SelectedRange>()
const rangeSummary = ref<SensorStatisticsSummaryResponse>()
const rangeLoading = ref(false)
let rangeTimer: ReturnType<typeof setTimeout> | undefined
// 늦게 온 이전 구간 응답이 최신 구간 통계를 덮지 않도록 요청 순번을 둔다.
let rangeRequestId = 0

const rangeColor = 'var(--color-primary-500)'
// 구간 통계 조회 함수를 받은 화면에서만 구간 표시줄을 보여준다.
const hasRangeSummary = computed(() => props.loadRangeSummary !== undefined)

// 새로 조회하면 차트도 처음부터 다시 그려지므로 구간 통계를 비운다.
watch(() => props.series, resetRange)
onBeforeUnmount(() => clearTimeout(rangeTimer))

function resetRange(): void {
  clearTimeout(rangeTimer)
  rangeRequestId += 1
  selectedRange.value = undefined
  rangeSummary.value = undefined
  rangeLoading.value = false
}

function handleZoomChange(zoom: ChartZoomRange | null): void {
  if (!props.loadRangeSummary) return
  const range = zoom ? toSelectedRange(zoom) : undefined
  if (!range) {
    resetRange()
    return
  }
  if (range.from === selectedRange.value?.from && range.to === selectedRange.value?.to) return

  clearTimeout(rangeTimer)
  selectedRange.value = range
  rangeTimer = setTimeout(() => loadRange(range), RANGE_QUERY_DELAY_MS)
}

// 보이는 첫·마지막 점의 시각으로 조회 구간을 만든다.
function toSelectedRange(zoom: ChartZoomRange): SelectedRange | undefined {
  const points = props.series?.points ?? []
  const start = points[zoom.startIndex]?.bucketAt
  const end = points[zoom.endIndex]?.bucketAt
  if (!start || !end) return undefined

  const duration = BUCKET_DURATION_MS[props.series?.bucket ?? 'raw'] ?? 1
  const to = new Date(new Date(end).getTime() + duration).toISOString()
  return { from: start, to, label: `${formatDateTime(start)} ~ ${formatDateTime(end)}` }
}

async function loadRange(range: SelectedRange): Promise<void> {
  const loader = props.loadRangeSummary
  if (!loader) return

  const requestId = ++rangeRequestId
  rangeLoading.value = true
  const summary = await loader({ from: range.from, to: range.to })
  if (requestId !== rangeRequestId) return

  rangeSummary.value = summary
  rangeLoading.value = false
}

// 측정값과 단위가 같은 값에만 단위를 붙인다. (수집포인트=개수, 분산=단위², 첨도·왜도=무차원)
function withUnit(value: number | undefined): string {
  const text = formatDecimal(value)
  return props.unit && text ? `${text} ${props.unit}` : text
}

const statisticRows = computed<StatisticRow[]>(() => {
  // 확대 구간이 있으면 그 구간 통계, 없으면 전체 기간 통계
  const summary = selectedRange.value ? rangeSummary.value : props.series?.summary
  if (!summary) return []

  return [
    {
      id: 1,
      collectionPoint: formatDecimal(summary.dataCount),
      average: withUnit(summary.mean),
      variance: formatDecimal(summary.variance),
      standardDeviation: withUnit(summary.stddev),
      median: withUnit(summary.median),
      mode: withUnit(summary.mode),
      kurtosis: formatDecimal(summary.kurtosis),
      skewness: formatDecimal(summary.skewness),
      max: withUnit(summary.maxValue),
      latest: withUnit(summary.latestValue),
    },
  ]
})

const chartOption = computed<ChartOption>(() => {
  const points = props.series?.points ?? []
  const mean = props.series?.summary?.mean ?? null
  const median = props.series?.summary?.median ?? null

  return {
    animation: false,
    // 시간축 아래에 범례 공간을 확보해 데이터와 겹치지 않도록 한다.
    grid: { top: 24, right: 16, bottom: 60, left: 38 },
    toolbox: { top: -4, right: 5 },
    // icon을 지정하지 않아야 시리즈의 lineStyle(점선/실선)을 그대로 물려받는다.
    legend: {
      bottom: 8,
      left: 'center',
      orient: 'horizontal',
      itemWidth: 17,
      itemHeight: 8,
      itemGap: 16,
      textStyle: { fontSize: 11, color: '#000000' },
      backgroundColor: '#ffffff',
    },
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value: number | string) => withUnit(Number(value)),
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: points.map((point) => formatDateTime(point.bucketAt)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfdfdf' } },
      axisLabel: { color: '#949494', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      scale: true,
      // 단위는 y축 위에 표시한다. 예: (A)
      name: props.unit ? `(${props.unit})` : undefined,
      nameGap: 8,
      nameTextStyle: { color: '#949494', fontSize: 10, align: 'right' },
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#949494', fontSize: 10 },
      splitLine: { lineStyle: { color: '#efefef' } },
    },
    series: [
      {
        name: '평균값',
        type: 'line',
        data: points.map(() => mean),
        symbol: 'none',
        lineStyle: { color: MEAN_COLOR, width: 1, type: 'dashed' },
        itemStyle: { color: MEAN_COLOR },
      },
      {
        name: '중앙값',
        type: 'line',
        data: points.map(() => median),
        symbol: 'none',
        lineStyle: { color: MEDIAN_COLOR, width: 1, type: 'dashed' },
        itemStyle: { color: MEDIAN_COLOR },
      },
      {
        // 이름이 비어 있어도 범례 형태는 유지한다.
        name: props.valueLabel || '측정값',
        type: 'line',
        data: points.map((point) => point.avgValue ?? null),
        symbol: 'none',
        lineStyle: { color: VALUE_COLOR, width: 1.5 },
        itemStyle: { color: VALUE_COLOR },
      },
    ],
  }
})
</script>

<style scoped lang="scss">
.sensor-series-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;

  &__chart {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    display: flex;
    overflow: hidden;
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
  }

  &__range {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
}
</style>
