import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type EquipmentDataResponse = components['schemas']['EquipmentDataResponse']

export type EquipmentSensorTreeResponse = components['schemas']['EquipmentSensorTreeResponse']

export type DiagTypeTreeResponse = components['schemas']['DiagTypeTreeResponse']

export interface EquipmentDataListParams {
  shopIds?: number[]
  mainlineIds?: number[]
  sublineIds?: number[]
  stationIds?: number[]
  unitIds?: number[]
  equipmentIds?: number[]
  diagTypeCodes?: string[]
  sensorTypeCodes?: string[]
  alarmLevels?: string[]
  startDate?: string
  endDate?: string
  page?: number
  size?: number
  sort?: string[]
}

export type EquipmentDataListResult = PagedResult<EquipmentDataResponse>

export async function getEquipmentDataList(
  params: EquipmentDataListParams = {},
): Promise<EquipmentDataListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<EquipmentDataResponse>>(
    '/equipment-datas',
    { params },
  )

  return unwrapList(data)
}

// 설비 > 진단타입 > 태그(센서) 트리. 데이터 분석 화면의 진단타입 선택 트리에 쓴다.
// 진단(equipment_diag) 연결이 없는 센서는 응답에서 제외된다.
export async function getEquipmentSensorTree(
  equipmentIds: number[],
): Promise<EquipmentSensorTreeResponse[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListEquipmentSensorTreeResponse']
  >('/equipment-datas/tree', { params: { equipmentIds } })

  return data.data ?? []
}

export interface EquipmentDiagTypeTreeParams {
  shopIds?: number[]
  mainlineIds?: number[]
  sublineIds?: number[]
  stationIds?: number[]
  diagTypeCodes?: string[]
  dataTypeCodes?: string[]
  alarmLevels?: string[]
}

// 진단타입 > 설비 > 태그(센서) 트리. 설비 데이터 다중조회 화면의 좌측 목록에 쓴다.
// 필터 결과 태그가 없는 설비/진단타입은 응답에서 제외된다.
export async function getEquipmentDiagTypeTree(
  params: EquipmentDiagTypeTreeParams = {},
): Promise<DiagTypeTreeResponse[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListDiagTypeTreeResponse']
  >('/equipment-datas/multi-tree', { params })

  return data.data ?? []
}

// 센서 알람 활성/비활성 토글 (ADMIN 전용)
export async function updateEquipmentDataAlarmActive(
  sensorId: number,
  isAlarmActive: boolean,
): Promise<void> {
  await axiosInstance.patch<components['schemas']['ApiResponseVoid']>(
    `/equipment-datas/${sensorId}/alarm-active`,
    null,
    { params: { isAlarmActive } },
  )
}
