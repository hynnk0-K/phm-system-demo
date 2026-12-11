import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type PmiStationResponse = components['schemas']['PmiStationResponse']
export type PmiEquipmentResponse = components['schemas']['PmiEquipmentResponse']
export type PmiSensorResponse = components['schemas']['PmiSensorResponse']
export type PmiAlarmResponse = components['schemas']['PmiAlarmResponse']
export type AlarmResponse = components['schemas']['AlarmResponse']
export type NotiRequestInfoResponse = components['schemas']['NotiRequestInfoResponse']

export interface AlarmListParams {
  unitIds?: number[]
  shopIds?: number[]
  mainLineIds?: number[]
  subLineIds?: number[]
  stationIds?: number[]
  diagTypeCodes?: string[]
  typeCodes?: string[]
  alarmLevels?: string[]
  alarmSentStatuses?: string[]
  alarmTypeCode?: string
  excludeTypeCodes?: string[]
  isConfirmed?: boolean
  equipmentIds?: number[]
  startDate?: string
  endDate?: string
  page?: number
  size?: number
  sort?: string[]
}

export type AlarmListResult = PagedResult<AlarmResponse>

// 알람 목록 조회 (페이징) — 알람 이력 화면용
export async function getAlarmList(params: AlarmListParams = {}): Promise<AlarmListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<AlarmResponse>>('/alarms', { params })

  return unwrapList(data)
}

// 알람 이력 엑셀 내보내기 — 목록과 동일한 필터로 xlsx 파일(blob) 반환
export type AlarmExcelExportParams = Omit<AlarmListParams, 'page' | 'size' | 'sort'>

export async function exportAlarmExcel(params: AlarmExcelExportParams = {}): Promise<Blob> {
  const { data } = await axiosInstance.get<Blob>('/alarms/export/excel', {
    params,
    responseType: 'blob',
  })

  return data
}

// PMI 미컨펌 알람을 스테이션 > 설비 > 센서 트리 구조로 조회
export async function getPmiAlarms(): Promise<PmiStationResponse[]> {
  const { data } =
    await axiosInstance.get<components['schemas']['ApiResponseListPmiStationResponse']>(
      '/alarms/pmi',
    )

  return data.data ?? []
}

// 스테이션 단위 알람 확인 처리
export async function confirmAlarmByStation(stationNodeId: number): Promise<void> {
  await axiosInstance.patch<components['schemas']['ApiResponseVoid']>(
    `/alarms/station/${stationNodeId}/confirm`,
  )
}

// 알람 단건 확인 처리
export async function confirmAlarm(alarmId: number): Promise<void> {
  await axiosInstance.patch<components['schemas']['ApiResponseVoid']>(`/alarms/${alarmId}/confirm`)
}

// 통지 요청 모달용 요약 정보 조회 (최근데이터/PMI/통계/설비URL 등 포함)
export async function getNotiRequestInfo(
  alarmId: number,
): Promise<NotiRequestInfoResponse | undefined> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseNotiRequestInfoResponse']
  >(`/alarms/${alarmId}/noti-request-info`)

  return data.data
}

// 미컨펌 알람 수 조회 (헤더 알람 카운트용)
export async function getUnconfirmedAlarmCount(): Promise<number> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseLong']>(
    '/alarms/unconfirmed-count',
  )

  return data.data ?? 0
}
