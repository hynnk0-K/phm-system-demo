import { computed, ref, watch } from 'vue'

import {
  getPlcDataSeries,
  type PlcSeriesResponse,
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
import { getSensorListAll } from '@/apis/sensors/sensorApi'
import type { DataBucket } from '@/constants/dataBucket'
import { callApi } from '@/utils/api/callApi'
import { toUtcIsoDateTime } from '@/utils/date'

import { resolveVmChartKind } from '../../components/vibration/vmChartKind'
import type { EquipmentDataSelection } from '../types'

/**
 * 선택된 설비 데이터(센서) 1건의 상세 조회 로직.
 * 선택 소스(설비 목록 표 / 설비 도면)와 무관하게 EquipmentDataSelection + 기간만 있으면 동작한다.
 */
export function useEquipmentDataDetail(source: {
  selection: () => EquipmentDataSelection | undefined
  periodStart: () => string
  periodEnd: () => string
}) {
  const selection = computed(source.selection)
  const periodStart = computed(source.periodStart)
  const periodEnd = computed(source.periodEnd)

  // 선택 행이 진동 데이터면 측정 정보/상태 데이터가 진동 모드로 바뀐다.
  // 진단타입이 VM 이어도 SKF 미연동 센서는 일반 시계열로 다룬다.
  const vmKind = computed(() =>
    resolveVmChartKind(selection.value?.diagTypeCode, selection.value?.nodeType),
  )
  const isVibration = computed(() => vmKind.value !== undefined)
  // 선택이 바뀌면 조건이 같아 보여도 상세를 다시 조회하기 위한 키
  const selectionKey = computed(() => selection.value?.sensorId ?? 0)

  const series = ref<PlcSeriesResponse>()
  const seriesLoading = ref(false)
  // 집계 버킷 기본값: raw (측정 정보 패널의 버튼 그룹으로 변경)
  const bucket = ref<DataBucket>('raw')

  // VM 트렌드 — 노드 타입에 따라 vibration(/vm-trend) 또는 scalar(/vm-trend-speed)
  const vibration = ref<VmTrendResponse>()
  const scalar = ref<TrendSpeedResponse>()
  // 평균진동/추세 요약 (/vm-increase-check)
  const vibrationSummary = ref<IncreaseCheckResponse>()
  const vibrationLoading = ref(false)

  // 기간은 메인 조회 버튼과 무관하게, range 피커의 확인(OK) 시점에 filters로 커밋된다.
  // 설비 목록 쿼리는 기간을 쓰지 않으므로, 측정 정보/차트만 기간 확정 또는 집계 단위(bucket) 변경 시 재조회된다.
  watch([selectionKey, periodStart, periodEnd, bucket], loadSeries, { immediate: true })
  watch([selectionKey, periodStart, periodEnd], loadVibration, { immediate: true })

  // 센서 측정 단위 코드(MEASURE_UNIT). 목록·도면 응답에는 없어 설비의 센서 목록에서 찾는다.
  const unitCode = ref<string>()
  watch(selectionKey, loadUnitCode, { immediate: true })

  async function loadUnitCode(): Promise<void> {
    unitCode.value = undefined
    const { sensorId, equipmentId } = selection.value ?? {}
    if (!sensorId || !equipmentId) return

    const sensors = await callApi(() => getSensorListAll({ equipmentId }))
    // 응답 전에 다른 데이터를 골랐으면 버린다.
    if (selection.value?.sensorId !== sensorId) return
    unitCode.value = sensors?.find((sensor) => sensor.id === sensorId)?.unitCode || undefined
  }

  // 차트에서 확대한 구간(from~to, UTC ISO)의 요약 통계. 같은 센서·집계 단위로 다시 조회한다.
  async function loadRangeSummary(range: {
    from: string
    to: string
  }): Promise<SensorStatisticsSummaryResponse | undefined> {
    const sensorId = selection.value?.sensorId
    if (!sensorId) return undefined

    const result = await callApi(
      () => getPlcDataSeries({ sensorId, from: range.from, to: range.to, bucket: bucket.value }),
      { errorToast: { text: '선택 구간 통계를 불러오지 못했습니다.' } },
    )
    return result?.summary
  }

  async function loadSeries(): Promise<void> {
    // VM(진동)은 /vm-trend 계열로 조회하므로 PLC series는 호출하지 않는다.
    if (isVibration.value) {
      series.value = undefined
      return
    }

    const sensorId = selection.value?.sensorId
    const from = toUtcIsoDateTime(periodStart.value)
    const to = toUtcIsoDateTime(periodEnd.value)
    if (!sensorId || !from || !to) {
      series.value = undefined
      return
    }

    seriesLoading.value = true
    try {
      const result = await callApi(
        () => getPlcDataSeries({ sensorId, from, to, bucket: bucket.value }),
        {
          errorToast: { text: '측정 데이터를 불러오지 못했습니다.' },
        },
      )
      series.value = result ?? undefined
    } finally {
      seriesLoading.value = false
    }
  }

  async function loadVibration(): Promise<void> {
    const sensorId = selection.value?.sensorId
    const from = toUtcIsoDateTime(periodStart.value)
    const to = toUtcIsoDateTime(periodEnd.value)
    if (!isVibration.value || !sensorId || !from || !to) {
      vibration.value = undefined
      scalar.value = undefined
      vibrationSummary.value = undefined
      return
    }

    // 차트 분기는 선택 행의 nodeType만으로 결정한다 (요약 응답과 무관).
    const kind = vmKind.value

    vibrationLoading.value = true
    try {
      // 요약 표(평균진동/추세)용. 차트와 무관하게 함께(병렬) 조회한다.
      const summaryPromise = loadVibrationSummary(sensorId)

      if (kind === 'vibration') {
        const [summary, result] = await Promise.all([
          summaryPromise,
          loadVmTrend(sensorId, from, to),
        ])
        vibrationSummary.value = summary
        vibration.value = result
        scalar.value = undefined
      } else if (kind === 'scalar') {
        const [summary, result] = await Promise.all([
          summaryPromise,
          loadScalarTrend(sensorId, from, to),
        ])
        vibrationSummary.value = summary
        scalar.value = result
        vibration.value = undefined
      } else {
        // skip(RECORDING) — 요약만 표시, 차트 없음
        vibrationSummary.value = await summaryPromise
        vibration.value = undefined
        scalar.value = undefined
      }
    } finally {
      vibrationLoading.value = false
    }
  }

  // 진동 트렌드 (/vm-trend). 집계하면 표의 행이 측정 시점이 아니라 버킷 시각이 되므로 원천값을 받는다.
  async function loadVmTrend(
    sensorId: number,
    from: string,
    to: string,
  ): Promise<VmTrendResponse | undefined> {
    const result = await callApi(() => getVmTrend({ sensorId, from, to, bucket: 'raw' }), {
      errorToast: { text: '진동 데이터를 불러오지 못했습니다.' },
    })

    return result ?? undefined
  }

  // 평균진동/추세 요약 (/vm-increase-check). 센서 단위라 상위 노드로 조회해 골라내던 과정이 없어졌다.
  async function loadVibrationSummary(
    sensorId: number,
  ): Promise<IncreaseCheckResponse | undefined> {
    const result = await callApi(() => getVmIncreaseCheck(sensorId), {
      errorToast: { text: '진동 요약을 불러오지 못했습니다.' },
    })

    return result ?? undefined
  }

  // 스칼라(속도/부하/온도) 트렌드 (/vm-trend-speed).
  async function loadScalarTrend(
    sensorId: number,
    from: string,
    to: string,
  ): Promise<TrendSpeedResponse | undefined> {
    const result = await callApi(() => getVmTrendSpeed({ sensorId, from, to }), {
      errorToast: { text: '측정 데이터를 불러오지 못했습니다.' },
    })

    return result ?? undefined
  }

  return {
    isVibration,
    vmKind,
    bucket,
    series,
    seriesLoading,
    vibration,
    scalar,
    vibrationSummary,
    vibrationLoading,
    unitCode,
    loadRangeSummary,
  }
}
