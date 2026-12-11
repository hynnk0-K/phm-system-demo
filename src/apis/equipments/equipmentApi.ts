import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type EquipmentResponse = components['schemas']['EquipmentResponse'] & {
  stationNodeId?: number
}
export type EquipmentRequest = components['schemas']['EquipmentRequest']

export interface EquipmentListParams {
  equipmentCode?: string
  name?: string
  shopId?: number
  mainlineId?: number
  sublineId?: number
  stationId?: number
  unitId?: number
  status?: string
  page?: number
  size?: number
  sort?: string[]
}

export type EquipmentListResult = PagedResult<EquipmentResponse>

export async function getEquipmentList(
  params: EquipmentListParams = {},
): Promise<EquipmentListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<EquipmentResponse>>('/equipments', {
    params,
  })

  return unwrapList(data)
}

export interface EquipmentInfoListParams {
  unitIds?: number[]
  equipmentCode?: string
  name?: string
  status?: string
  shopIds?: number[]
  mainlineIds?: number[]
  sublineIds?: number[]
  stationIds?: number[]
  page?: number
  size?: number
  sort?: string[]
}

// 설비정보 화면 전용 목록. 노드(샵/메인라인/서브라인/스테이션) 멀티 필터를 지원한다.
export async function getEquipmentInfoList(
  params: EquipmentInfoListParams = {},
): Promise<EquipmentListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<EquipmentResponse>>('/equipments-info', {
    params,
  })

  return unwrapList(data)
}

export async function createEquipment(payload: EquipmentRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/equipments', payload)
}

export async function updateEquipment(id: number, payload: EquipmentRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/equipments/${id}`, payload)
}

export async function deleteEquipments(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/equipments', {
    data: ids,
  })
}
