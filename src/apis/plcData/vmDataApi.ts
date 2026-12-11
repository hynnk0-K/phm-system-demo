import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import type { DataBucket } from '@/constants/dataBucket'

// VM(진동) 센서 전용 API. 외부 SKF 서버(/trend_vibration, /trend_speed, /spectra_data,
// /threeD_data, /increase_check)를 대체하며,
// 식별자가 referenceId + interfaceId 조합에서 sensorId 하나로 바뀌었다.
export type VmTrendResponse = components['schemas']['VmTrendResponse']
export type VmThresholdPointResponse = components['schemas']['VmThresholdPointResponse']
export type TrendSpeedResponse = components['schemas']['TrendSpeedResponse']
export type SpectrumDetailResponse = components['schemas']['SpectrumDetailResponse']
export type SpectrumSeriesResponse = components['schemas']['SpectrumSeriesResponse']
export type IncreaseCheckResponse = components['schemas']['IncreaseCheckResponse']

export interface VmTrendParams {
  sensorId: number
  from: string
  to: string
  bucket?: DataBucket
}

// F5Amp 트렌드 + 시점별 기준선 + 스펙트럼 측정 마커.
// series는 PLC 시계열과 동일한 구조라 기간 요약 통계도 같이 온다.
export async function getVmTrend(params: VmTrendParams): Promise<VmTrendResponse | undefined> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseVmTrendResponse']>(
    '/plc-data/vm-trend',
    { params },
  )

  return data.data
}

export interface VmTrendSpeedParams {
  sensorId: number
  from: string
  to: string
}

// 스칼라(속도·부하·온도) 트렌드. SKF DB 실시간 조회라 PHM 수집 데이터가 아니다.
export async function getVmTrendSpeed(
  params: VmTrendSpeedParams,
): Promise<TrendSpeedResponse | undefined> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseTrendSpeedResponse']>(
    '/plc-data/vm-trend-speed',
    { params },
  )

  return data.data
}

export interface VmSpectrumParams {
  sensorId: number
  // 트렌드 차트의 스펙트럼 마커가 들고 있는 SKF 측정 ID
  idMeasurement: number
}

// 측정 1건의 FFT 스펙트럼 (주파수 × 진폭).
export async function getVmSpectrum(
  params: VmSpectrumParams,
): Promise<SpectrumDetailResponse | undefined> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseSpectrumDetailResponse']
  >('/plc-data/vm-spectrum', { params })

  return data.data
}

export interface VmSpectrumSeriesParams {
  sensorId: number
  // 최근 N건. 서버 기본값 40.
  limit?: number
}

// 시간순 스펙트럼 목록. Heatmap과 3D Plot이 같은 응답을 공유한다.
// 조회 기간이 아니라 "최근 N건" 기준이다(기간 파라미터는 서버에 추가 요청해 둔 상태).
export async function getVmSpectrumSeries(
  params: VmSpectrumSeriesParams,
): Promise<SpectrumSeriesResponse | undefined> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseSpectrumSeriesResponse']
  >('/plc-data/vm-spectrum-series', { params })

  return data.data
}

// 진동 추세 판정 (평균진동 + 상승/하강). 센서 단위라 상위 노드로 조회 후 골라내던 과정이 없어졌다.
// change 는 "up" | "down" | "normal" | "" 이고, 진동센서가 아니거나 SKF 미연동이면 둘 다 빈 문자열이다.
export async function getVmIncreaseCheck(
  sensorId: number,
): Promise<IncreaseCheckResponse | undefined> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseIncreaseCheckResponse']
  >('/plc-data/vm-increase-check', { params: { sensorId } })

  return data.data
}
