import { markRaw, ref } from 'vue'

import {
  getEquipmentBars,
  getPlcCandles,
  getPlcMultiSeries,
  getPlcSeriesCompare,
  type PlcCandlePointResponse,
  type PlcEquipmentBarGroup,
  type PlcSensorSeriesCompareResponse,
  type PlcSensorSeriesResponse,
  type PlcSeriesPointResponse,
  type SensorStatisticsSummaryResponse,
} from '@/apis/plcData/plcDataApi'
import {
  getVmIncreaseCheck,
  getVmTrend,
  getVmTrendSpeed,
  type IncreaseCheckResponse,
  type TrendSpeedResponse,
  type VmTrendResponse,
} from '@/apis/plcData/vmDataApi'
import { type DataBucket, normalizeDataBucket, toCandleBucket } from '@/constants/dataBucket'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds, toUtcIsoDateTime } from '@/utils/date'

import { resolveVmChartKind, type VmChartKind } from '../../components/vibration/vmChartKind'

/** 차트로 그릴 대상. 이름은 응답이 아니라 진단타입 트리에서 가져온다. */
export interface AnalysisChartTarget {
  sensorId: number
  sensorName: string
  equipmentName: string
  diagTypeCode: string
  diagTypeName: string
  // SKF 노드 타입. 진동 데이터의 차트 종류 분기 기준이다.
  nodeType?: number
}

/**
 * 카드 안의 시리즈 하나. 색은 카드 안에서의 순서로 정해진다.
 * 보통은 센서 하나지만, 기간비교에서는 같은 센서의 기간(A/B) 하나가 된다.
 */
export interface AnalysisChartSeries extends AnalysisChartTarget {
  // 차트 범례와 통계표에서 시리즈를 구분하는 값. 기간비교면 기간 문자열이다.
  label: string
  summary?: SensorStatisticsSummaryResponse
  // 포인트는 수천 건까지 늘어나고 읽기 전용이라 반응형에서 뺀다.
  points: PlcSeriesPointResponse[]
}

/** 차트 카드. 겹쳐보기 전에는 시리즈가 하나다. */
export interface AnalysisChart {
  // 카드 키. 대표 센서(시리즈 첫 항목)의 ID 를 쓰고, 겹쳐보기로 시리즈가 늘어도 유지된다.
  chartId: number
  series: AnalysisChartSeries[]
  bucket: DataBucket
  // 기간비교 카드. 시리즈가 센서가 아니라 기간(A/B)으로 나뉜다.
  periodCompare: boolean
  // 캔들은 센서 단위 조회라 시리즈가 하나일 때만 쓸 수 있다.
  candle: boolean
  candles: PlcCandlePointResponse[]
  loading: boolean
  // 진동(VM) 카드일 때만 채워진다. 트렌드 구성이 달라 전용 API 결과를 그대로 들고 있는다.
  vmKind?: VmChartKind
  trend?: VmTrendResponse
  scalar?: TrendSpeedResponse
  vmSummary?: IncreaseCheckResponse
}

/**
 * 진동(VM) 전용 렌더링 대상인지.
 * 기간비교는 두 기간을 겹쳐 보는 게 목적이라 진동도 일반 시계열로 그린다.
 */
export function isVibrationChart(chart: AnalysisChart): boolean {
  return !chart.periodCompare && chart.vmKind !== undefined
}

// 진동 전용 트렌드를 쓰는 대상인지. undefined 면 일반 PLC 시계열로 그린다.
function vmKindOf(target: AnalysisChartTarget): VmChartKind | undefined {
  return resolveVmChartKind(target.diagTypeCode, target.nodeType)
}

/**
 * 조회 결과 차트 목록. 조회 직후에는 센서 1개당 카드 1개다.
 * 조회는 기간비교가 없는 동안 항상 /plc-data/series/multi 를 쓴다. (센서가 하나여도 동일)
 */
export function useAnalysisCharts() {
  const charts = ref<AnalysisChart[]>([])
  const loading = ref(false)

  // 카드별 재조회에 쓰려고 조회 시점의 기간을 그대로 들고 있는다. (필터를 만져도 영향받지 않게)
  let appliedFrom = ''
  let appliedTo = ''
  // 기간비교 B 구간. 비어 있으면 기간비교가 아니다.
  let appliedFromB = ''
  let appliedToB = ''

  async function load(params: {
    targets: AnalysisChartTarget[]
    periodStart: string
    periodEnd: string
    comparePeriodStart?: string
    comparePeriodEnd?: string
  }): Promise<void> {
    const from = toUtcIsoDateTime(params.periodStart)
    const to = toUtcIsoDateTime(params.periodEnd)

    if (params.targets.length === 0 || !from || !to) {
      charts.value = []
      return
    }

    appliedFrom = from
    appliedTo = to
    appliedFromB = toUtcIsoDateTime(params.comparePeriodStart) ?? ''
    appliedToB = toUtcIsoDateTime(params.comparePeriodEnd) ?? ''

    if (appliedFromB && appliedToB) {
      await loadCompare(params.targets)
      return
    }

    loading.value = true
    try {
      // 진동은 전용 트렌드 API라 멀티 조회에서 빼고 센서 단위로 따로 받는다.
      const plcTargets = params.targets.filter((target) => vmKindOf(target) === undefined)
      const vmTargets = params.targets.filter((target) => vmKindOf(target) !== undefined)

      const [result, vmResult] = await Promise.all([
        plcTargets.length ? fetchSeries(plcTargets.map((target) => target.sensorId)) : [],
        Promise.all(vmTargets.map((target) => fetchVmTrend(target))),
      ])

      // 카드 순서는 선택 순서를 따른다. 없는 센서는 응답에서 빠지므로 건너뛴다.
      charts.value = params.targets.flatMap((target) => {
        const vmKind = vmKindOf(target)
        if (vmKind) {
          const loaded = vmResult.find((item) => item.sensorId === target.sensorId)
          return [
            {
              ...emptyChart(target),
              vmKind,
              trend: loaded?.trend,
              scalar: loaded?.scalar,
              vmSummary: loaded?.summary,
            },
          ]
        }

        const series = result.find((item) => item.sensorId === target.sensorId)
        if (!series) return []

        return [
          {
            ...emptyChart(target),
            series: [toSeries(target, target.sensorName, series.summary, series.points)],
            bucket: normalizeDataBucket(series.bucket),
          },
        ]
      })
    } finally {
      loading.value = false
    }
  }

  // 카드 기본값. 진동/비진동 모두 여기서 시작한다.
  function emptyChart(target: AnalysisChartTarget): AnalysisChart {
    return {
      chartId: target.sensorId,
      series: [toSeries(target, target.sensorName, undefined, [])],
      bucket: 'raw',
      periodCompare: false,
      candle: false,
      candles: [],
      loading: false,
    }
  }

  // 진동 카드 1개분. 스펙트럼이 있는 타입만 요약(평균진동/변동합계)을 함께 받는다.
  // 집계하면 스펙트럼 마커와 시각이 어긋나므로 원천값 그대로 받는다.
  async function fetchVmTrend(target: AnalysisChartTarget) {
    const sensorId = target.sensorId
    const kind = vmKindOf(target)

    // skip(RECORDING) — 그릴 차트가 없다.
    if (kind === 'skip') return { sensorId }

    if (kind === 'scalar') {
      const scalar = await callApi(
        () => getVmTrendSpeed({ sensorId, from: appliedFrom, to: appliedTo }),
        { errorToast: false },
      )
      return { sensorId, scalar: scalar ?? undefined }
    }

    const [trend, summary] = await Promise.all([
      callApi(() => getVmTrend({ sensorId, from: appliedFrom, to: appliedTo, bucket: 'raw' }), {
        errorToast: false,
      }),
      callApi(() => getVmIncreaseCheck(sensorId), { errorToast: false }),
    ])

    return {
      sensorId,
      trend: trend ? markRaw(trend) : undefined,
      summary: summary ?? undefined,
    }
  }

  async function changeBucket(chartId: number, bucket: DataBucket): Promise<void> {
    const chart = findChart(chartId)
    if (!chart) return

    chart.bucket = bucket
    await refresh(chart)
  }

  async function toggleCandle(chartId: number): Promise<void> {
    const chart = findChart(chartId)
    if (!chart) return

    chart.candle = !chart.candle
    // 캔들은 raw 를 지원하지 않으므로 켜는 순간 가장 작은 집계 단위로 올린다.
    if (chart.candle) chart.bucket = toCandleBucket(chart.bucket)

    await refresh(chart)
  }

  /**
   * 겹쳐보기. 이 카드가 그릴 센서를 mergedSensorIds 로 맞춘다.
   * 새로 들어온 센서는 원래 있던 카드에서 옮겨오고, 빠진 센서는 자기 카드로 되돌린다.
   */
  async function setMergedSensors(chartId: number, mergedSensorIds: number[]): Promise<void> {
    const chart = findChart(chartId)
    if (!chart) return

    const keep = new Set([chartId, ...mergedSensorIds])

    // 빠진 시리즈는 자기 카드로 되돌린다. (이 카드 바로 뒤에 놓아 위치를 잃지 않게)
    const removed = chart.series.filter((item) => !keep.has(item.sensorId))
    const chartIndex = charts.value.indexOf(chart)
    removed.forEach((item, index) => {
      charts.value.splice(chartIndex + 1 + index, 0, {
        chartId: item.sensorId,
        series: [item],
        bucket: chart.bucket,
        periodCompare: false,
        candle: false,
        candles: [],
        loading: false,
      })
    })

    // 새로 들어온 센서는 원래 있던 카드에서 떼어온다.
    const added = mergedSensorIds
      .filter((id) => !chart.series.some((item) => item.sensorId === id))
      .flatMap((id) => takeSeries(id))

    chart.series = [...chart.series.filter((item) => keep.has(item.sensorId)), ...added]
    // 시리즈가 여러 개면 캔들은 의미가 없다.
    if (chart.series.length > 1) chart.candle = false

    // 옮겨온 시리즈는 다른 집계 단위로 받았을 수 있어 카드 기준으로 다시 맞춘다.
    await refresh(chart)
  }

  // 다른 카드에서 시리즈를 떼어낸다. 카드가 비면 없애고, 대표 센서가 빠지면 다음 시리즈가 대표가 된다.
  function takeSeries(sensorId: number): AnalysisChartSeries[] {
    const source = charts.value.find((chart) =>
      chart.series.some((item) => item.sensorId === sensorId),
    )
    if (!source) return []

    const target = source.series.find((item) => item.sensorId === sensorId)
    source.series = source.series.filter((item) => item.sensorId !== sensorId)

    if (source.series.length === 0) {
      charts.value = charts.value.filter((chart) => chart !== source)
    } else {
      source.chartId = source.series[0].sensorId
    }

    return target ? [target] : []
  }

  // 센서 하나의 캔들. 겹쳐보기·기간비교 카드에서 항목을 골라 모달로 볼 때도 같은 함수를 쓴다.
  // periodIndex 는 기간비교에서 어느 기간(0=기간1, 1=기간2)을 볼지 가리킨다.
  async function fetchCandles(
    sensorId: number,
    bucket: DataBucket,
    periodIndex = 0,
  ): Promise<PlcCandlePointResponse[]> {
    const from = periodIndex === 1 ? appliedFromB : appliedFrom
    const to = periodIndex === 1 ? appliedToB : appliedTo
    if (!from || !to) return []

    const result = await callApi(
      () =>
        getPlcCandles({
          sensorId,
          from,
          to,
          bucket: toCandleBucket(bucket),
        }),
      { errorToast: { text: '캔들 데이터를 불러오지 못했습니다.' } },
    )

    return result?.candles ?? []
  }

  // 설비축 막대(통계 뷰). 조회 시점 기간으로 센서별 요약 막대를 받는다.
  async function fetchEquipmentBars(
    sensorIds: number[],
    bucket?: DataBucket,
  ): Promise<PlcEquipmentBarGroup[]> {
    if (!appliedFrom || !appliedTo || sensorIds.length === 0) return []

    const result = await callApi(
      () => getEquipmentBars({ sensorIds, from: appliedFrom, to: appliedTo, bucket }),
      { errorToast: { text: '통계 데이터를 불러오지 못했습니다.' } },
    )

    return result ?? []
  }

  // 카드 하나를 현재 상태(집계 단위 / 캔들 여부)로 다시 받는다.
  async function refresh(chart: AnalysisChart): Promise<void> {
    chart.loading = true
    try {
      if (chart.candle) {
        // 캔들 응답에는 요약 통계가 없어서 표는 직전 시계열 조회 값을 그대로 둔다.
        chart.candles = markRaw(await fetchCandles(chart.chartId, chart.bucket))
        return
      }

      if (chart.periodCompare) {
        const compared = await fetchCompare([chart.chartId], chart.bucket)
        const series = compared.find((item) => item.sensorId === chart.chartId)
        if (series) chart.series = toPeriodSeries(chart.series[0], series)
        return
      }

      const result = await fetchSeries(
        chart.series.map((item) => item.sensorId),
        chart.bucket,
      )

      chart.series = chart.series.map((item) => {
        const series = result.find((found) => found.sensorId === item.sensorId)
        return series ? toSeries(item, item.label, series.summary, series.points) : item
      })
    } finally {
      chart.loading = false
    }
  }

  function findChart(chartId: number): AnalysisChart | undefined {
    return charts.value.find((chart) => chart.chartId === chartId)
  }

  // bucket 미지정이면 백엔드가 기간 길이로 알아서 고른다.
  async function fetchSeries(
    sensorIds: number[],
    bucket?: DataBucket,
  ): Promise<PlcSensorSeriesResponse[]> {
    if (!appliedFrom || !appliedTo) return []

    const result = await callApi(
      () => getPlcMultiSeries({ sensorIds, from: appliedFrom, to: appliedTo, bucket }),
      { errorToast: { text: '차트 데이터를 불러오지 못했습니다.' } },
    )

    return result ?? []
  }

  // 초기화처럼 조건이 비워졌을 때 결과만 지운다.
  function clear(): void {
    charts.value = []
  }

  // 기간비교 조회. 데이터 하나가 카드 하나이고, 그 안에서 기간(A/B)이 시리즈가 된다.
  async function loadCompare(targets: AnalysisChartTarget[]): Promise<void> {
    loading.value = true
    try {
      const result = await fetchCompare(targets.map((target) => target.sensorId))

      charts.value = targets.flatMap((target) => {
        const compared = result.find((item) => item.sensorId === target.sensorId)
        if (!compared) return []

        return [
          {
            chartId: target.sensorId,
            series: toPeriodSeries(target, compared),
            bucket: normalizeDataBucket(compared.bucket),
            periodCompare: true,
            candle: false,
            candles: [],
            loading: false,
          },
        ]
      })
    } finally {
      loading.value = false
    }
  }

  async function fetchCompare(
    sensorIds: number[],
    bucket?: DataBucket,
  ): Promise<PlcSensorSeriesCompareResponse[]> {
    if (!appliedFrom || !appliedTo || !appliedFromB || !appliedToB) return []

    const result = await callApi(
      () =>
        getPlcSeriesCompare({
          sensorIds,
          from: appliedFrom,
          to: appliedTo,
          fromB: appliedFromB,
          toB: appliedToB,
          bucket,
        }),
      { errorToast: { text: '기간비교 데이터를 불러오지 못했습니다.' } },
    )

    return result ?? []
  }

  return {
    charts,
    loading,
    load,
    changeBucket,
    toggleCandle,
    setMergedSensors,
    fetchCandles,
    fetchEquipmentBars,
    clear,
  }
}

// 기간비교 응답의 periods(A/B)를 카드 시리즈로 펼친다.
function toPeriodSeries(
  target: AnalysisChartTarget,
  compared: PlcSensorSeriesCompareResponse,
): AnalysisChartSeries[] {
  return (compared.periods ?? []).map((period) =>
    toSeries(target, toPeriodLabel(period.from, period.to), period.summary, period.points),
  )
}

function toPeriodLabel(from?: string, to?: string): string {
  return `${formatDateTimeWithSeconds(from)}~${formatDateTimeWithSeconds(to)}`
}

function toSeries(
  target: AnalysisChartTarget,
  label: string,
  summary?: SensorStatisticsSummaryResponse,
  points?: PlcSeriesPointResponse[],
): AnalysisChartSeries {
  return {
    ...target,
    label,
    summary,
    points: markRaw(points ?? []),
  }
}
