import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type EquipmentDiagResponse = components['schemas']['EquipmentDiagResponse']
export type EquipmentDiagRequest = components['schemas']['EquipmentDiagRequest']

export interface EquipmentDiagListParams {
  equipmentId?: number
  typeCode?: string
  code?: string
  status?: string
  equipmentName?: string
  stationName?: string
  page?: number
  size?: number
  sort?: string[]
}

export type EquipmentDiagListResult = PagedResult<EquipmentDiagResponse>

export async function getEquipmentDiagList(
  params: EquipmentDiagListParams = {},
): Promise<EquipmentDiagListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<EquipmentDiagResponse>>(
    '/equipment-diags',
    { params },
  )

  return unwrapList(data)
}

export async function createEquipmentDiag(payload: EquipmentDiagRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/equipment-diags', payload)
}

export async function updateEquipmentDiag(
  id: number,
  payload: EquipmentDiagRequest,
): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(
    `/equipment-diags/${id}`,
    payload,
  )
}

export async function deleteEquipmentDiags(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/equipment-diags', {
    data: ids,
  })
}
