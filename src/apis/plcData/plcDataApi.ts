import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import type { CandleBucket, DataBucket } from '@/constants/dataBucket'

export type PlcSeriesResponse = components['schemas']['PlcSeriesResponse']
export type PlcSeriesPointResponse = components['schemas']['PlcSeriesPointResponse']
export type PlcSensorSeriesResponse = components['schemas']['PlcSensorSeriesResponse']
export type PlcSensorSeriesCompareResponse = components['schemas']['PlcSensorSeriesCompareResponse']
export type PlcSeriesPeriodResponse = components['schemas']['PlcSeriesPeriodResponse']
export type SensorStatisticsSummaryResponse =
  components['schemas']['SensorStatisticsSummaryResponse']
export type PlcCandleResponse = components['schemas']['PlcCandleResponse']
export type PlcCandlePointResponse = components['schemas']['PlcCandlePointResponse']
export type PlcEquipmentBarResponse = components['schemas']['PlcEquipmentBarResponse']

// TODO(임시): sumValue(기간 합산값)는 summary와 같은 레벨(센서 직속)로 내려오며
// 아직 생성 타입에 없어 여기서 확장한다. api-docs.json 갱신 + `pnpm gen:api-types` 재생성 후 제거.
type EquipmentBarSensor = components['schemas']['PlcEquipmentBarSensorResponse'] & {
  sumValue?: number | null
}
export type PlcEquipmentBarGroup = Omit<PlcEquipmentBarResponse, 'sensors'> & {
  sensors?: EquipmentBarSensor[]
}

export interface PlcDataSeriesParams {
  sensorId: number
  from: string
  to: string
  bucket?: DataBucket
}

// 센서 시계열(points) + 기간 요약 통계(summary) + 임계값(thresholds) 조회.
export async function getPlcDataSeries(
  params: PlcDataSeriesParams,
): Promise<PlcSeriesResponse | undefined> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponsePlcSeriesResponse']>(
    '/plc-data/series',
    { params },
  )

  return data.data
}

export interface PlcMultiSeriesParams {
  sensorIds: number[]
  from: string
  to: string
  bucket?: DataBucket
}

// 멀티 센서 시계열. 센서 개수만큼 배열로 오며 각 항목에 설비명/진단타입/태그명이 함께 담긴다.
// (겹쳐보기·진단타입별 구분 모두 이 응답을 화면에서 다르게 그룹핑해 그린다)
export async function getPlcMultiSeries(
  params: PlcMultiSeriesParams,
): Promise<PlcSensorSeriesResponse[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListPlcSensorSeriesResponse']
  >('/plc-data/series/multi', { params })

  return data.data ?? []
}

export interface PlcSeriesCompareParams {
  // 기간비교는 센서 최대 4개까지 지원한다.
  sensorIds: number[]
  from: string
  to: string
  fromB: string
  toB: string
  bucket?: DataBucket
}

// 기간비교(A/B) 조회. 센서당 1건이며 요약/임계값/포인트만 periods 배열로 나뉜다.
export async function getPlcSeriesCompare(
  params: PlcSeriesCompareParams,
): Promise<PlcSensorSeriesCompareResponse[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListPlcSensorSeriesCompareResponse']
  >('/plc-data/series/compare', { params })

  return data.data ?? []
}

export interface PlcCandlesParams {
  sensorId: number
  from: string
  to: string
  bucket: CandleBucket
}

// 캔들(시가/고가/저가/종가) 조회. 양봉/음봉 색은 close >= open 기준으로 화면에서 계산한다.
export async function getPlcCandles(
  params: PlcCandlesParams,
): Promise<PlcCandleResponse | undefined> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponsePlcCandleResponse']>(
    '/plc-data/candles',
    { params },
  )

  return data.data
}

export interface PlcEquipmentBarsParams {
  sensorIds: number[]
  from: string
  to: string
  bucket?: DataBucket
}

// 설비축 막대차트 조회. 센서마다 기간 전체를 하나로 합쳐 막대 1개(높이=summary.mean).
// 센서당 1건씩 평평한 배열, equipmentId 오름차순 → 화면에서 equipmentId 로 X축 그룹을 묶는다.
export async function getEquipmentBars(
  params: PlcEquipmentBarsParams,
): Promise<PlcEquipmentBarGroup[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListPlcEquipmentBarResponse']
  >('/plc-data/bars/by-equipment', { params })

  return data.data ?? []
}
