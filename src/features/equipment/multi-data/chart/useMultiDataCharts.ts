import { markRaw, ref } from 'vue'

import { getPlcDataSeries, type PlcSeriesResponse } from '@/apis/plcData/plcDataApi'
import {
  getVmIncreaseCheck,
  getVmTrend,
  getVmTrendSpeed,
  type IncreaseCheckResponse,
  type TrendSpeedResponse,
  type VmTrendResponse,
} from '@/apis/plcData/vmDataApi'
import { type DataBucket, normalizeDataBucket } from '@/constants/dataBucket'
import { callApi } from '@/utils/api/callApi'
import { toUtcIsoDateTime } from '@/utils/date'
import { toast } from '@/utils/toast'

import { resolveVmChartKind, type VmChartKind } from '../../components/vibration/vmChartKind'
import type { MultiDataSelection } from '../types'

/** 체크한 데이터 1개 = 차트 카드 1개 */
export interface MultiDataChart extends MultiDataSelection {
  // 시계열 포인트가 수천 건까지 늘어나고 읽기 전용이라 반응형에서 뺀다.
  // 진동(VM)은 trend/scalar, 그 밖은 series 를 채운다.
  series?: PlcSeriesResponse
  trend?: VmTrendResponse
  scalar?: TrendSpeedResponse
  summary?: IncreaseCheckResponse
  // 집계 단위. 처음에는 백엔드가 기간 길이로 골라 준 값을 그대로 받는다. (진동은 쓰지 않는다)
  bucket: DataBucket
  loading: boolean
}

// 진동은 트렌드/기준선/요약 구성이 달라 전용 API를 쓴다. 판별 기준은 세 화면이 같다.
export function chartKindOf(chart: MultiDataSelection): VmChartKind | undefined {
  return resolveVmChartKind(chart.diagTypeCode, chart.nodeType)
}

export function isVibrationChart(chart: MultiDataSelection): boolean {
  return chartKindOf(chart) !== undefined
}

/**
 * 체크한 데이터의 시계열 카드 목록.
 * 체크가 바뀔 때마다 새로 들어온 데이터만 조회하고, 빠진 데이터는 카드를 없앤다.
 * (이미 그려둔 카드는 다시 받지 않는다 — 사용자가 바꿔 놓은 카드 순서도 그대로 유지된다)
 */
export function useMultiDataCharts() {
  const charts = ref<MultiDataChart[]>([])

  // 집계 단위를 바꿀 때 다시 쓰려고 조회 시점의 기간을 들고 있는다. (필터를 만져도 영향받지 않게)
  let appliedFrom = ''
  let appliedTo = ''

  async function sync(
    selections: MultiDataSelection[],
    periodStart: string,
    periodEnd: string,
  ): Promise<void> {
    const from = toUtcIsoDateTime(periodStart)
    const to = toUtcIsoDateTime(periodEnd)
    if (!from || !to) return

    const periodChanged = from !== appliedFrom || to !== appliedTo
    appliedFrom = from
    appliedTo = to

    const kept = new Set(selections.map((selection) => selection.sensorId))
    charts.value = charts.value.filter((chart) => kept.has(chart.sensorId))

    const added = selections.filter(
      (selection) => !charts.value.some((chart) => chart.sensorId === selection.sensorId),
    )

    // 기간이 바뀌면 그려둔 카드도 새 기간으로 다시 받는다. 기간이 그대로면 새로 체크한 것만 받으면 되고,
    // 이때 이미 있는 카드는 순서도 집계 단위도 건드리지 않는다.
    const targetIds = new Set(
      [...(periodChanged ? charts.value : []), ...added].map((item) => item.sensorId),
    )
    if (targetIds.size === 0) return

    // 조회 중에도 카드는 먼저 자리를 잡는다. (체크 → 카드 등장까지 비어 보이지 않게)
    // bucket 은 응답에서 확정되므로, 그전까지는 집계 단위 UI 를 감춘다. (ChartCard)
    charts.value = [
      ...charts.value.map((chart) =>
        targetIds.has(chart.sensorId) ? { ...chart, loading: true } : chart,
      ),
      ...added.map((selection) => ({ ...selection, bucket: 'raw' as const, loading: true })),
    ]

    // 카드마다 데이터 1개라 센서 단위 조회를 그대로 쓴다. (멀티 조회는 데이터 분석 전용)
    // 하나가 실패해도 나머지 카드는 그려야 하므로 요청을 따로 감싸고, 실패는 한 번만 알린다.
    const targets = charts.value.filter((chart) => targetIds.has(chart.sensorId))
    const result = await Promise.all(targets.map((chart) => load(chart, from, to)))

    if (result.some((item) => item.failed)) {
      toast.error('일부 차트 데이터를 불러오지 못했습니다.')
    }

    charts.value = charts.value.map((chart) => {
      const loaded = result.find((item) => item.sensorId === chart.sensorId)
      return loaded ? { ...chart, ...loaded.patch, loading: false } : chart
    })
  }

  // 진동은 노드 타입까지 봐서 트렌드 API를 고르고, 그 밖은 PLC 시계열을 그대로 쓴다.
  function load(chart: MultiDataChart, from: string, to: string): Promise<LoadResult> {
    const kind = chartKindOf(chart)
    if (kind === undefined) return loadSeries(chart, from, to)
    if (kind === 'scalar') return loadScalar(chart, from, to)

    // skip(RECORDING) — 그릴 차트가 없다.
    if (kind === 'skip')
      return Promise.resolve({ sensorId: chart.sensorId, failed: false, patch: {} })

    return loadVibration(chart, from, to)
  }

  // 비진동: 집계 단위를 넘기지 않으므로 새 기간 길이에 맞는 자동 집계 단위로 돌아간다.
  async function loadSeries(chart: MultiDataChart, from: string, to: string): Promise<LoadResult> {
    const series = await callApi(() => getPlcDataSeries({ sensorId: chart.sensorId, from, to }), {
      errorToast: false,
    })

    return {
      sensorId: chart.sensorId,
      failed: !series,
      patch: { series: series && markRaw(series), bucket: normalizeDataBucket(series?.bucket) },
    }
  }

  // 진동: 트렌드와 요약(평균진동/변동합계)을 함께 받는다.
  // 집계하면 스펙트럼 마커와 시각이 어긋나므로 원천값 그대로 받는다.
  async function loadVibration(
    chart: MultiDataChart,
    from: string,
    to: string,
  ): Promise<LoadResult> {
    const [trend, summary] = await Promise.all([
      callApi(() => getVmTrend({ sensorId: chart.sensorId, from, to, bucket: 'raw' }), {
        errorToast: false,
      }),
      callApi(() => getVmIncreaseCheck(chart.sensorId), { errorToast: false }),
    ])

    return {
      sensorId: chart.sensorId,
      failed: !trend,
      patch: { trend: trend && markRaw(trend), summary: summary ?? undefined },
    }
  }

  // 스칼라(속도/부하/온도): 기준값이 측정 시점마다 함께 오므로 요약 조회가 없다.
  async function loadScalar(chart: MultiDataChart, from: string, to: string): Promise<LoadResult> {
    const scalar = await callApi(() => getVmTrendSpeed({ sensorId: chart.sensorId, from, to }), {
      errorToast: false,
    })

    return {
      sensorId: chart.sensorId,
      failed: !scalar,
      patch: { scalar: scalar && markRaw(scalar) },
    }
  }

  // 집계 단위 변경. 기간은 그대로 두고 해당 카드만 다시 받는다. (진동 카드는 집계 단위가 없다)
  async function changeBucket(sensorId: number, bucket: DataBucket): Promise<void> {
    const previousBucket = charts.value.find((chart) => chart.sensorId === sensorId)?.bucket
    if (!previousBucket) return

    update(sensorId, { bucket, loading: true })

    const series = await callApi(
      () => getPlcDataSeries({ sensorId, from: appliedFrom, to: appliedTo, bucket }),
      { errorToast: { text: '차트 데이터를 불러오지 못했습니다.' } },
    )

    // 실패하면 그리던 차트를 지우지 않고 이전 집계 단위로 되돌린다. (선택값과 차트가 어긋나지 않게)
    if (!series) {
      update(sensorId, { bucket: previousBucket, loading: false })
      return
    }

    update(sensorId, { series: markRaw(series), loading: false })
  }

  interface LoadResult {
    sensorId: number
    failed: boolean
    patch: Partial<MultiDataChart>
  }

  function update(sensorId: number, patch: Partial<MultiDataChart>): void {
    charts.value = charts.value.map((chart) =>
      chart.sensorId === sensorId ? { ...chart, ...patch } : chart,
    )
  }

  function clear(): void {
    charts.value = []
  }

  return { charts, sync, changeBucket, clear }
}
