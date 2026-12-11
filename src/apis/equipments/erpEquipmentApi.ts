import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type ErpEquipmentMasterResponse = components['schemas']['ErpEquipmentMasterResponse']

export interface ErpEquipmentMasterListParams {
  plantNo?: string
  facilityNo?: string
  facilityName?: string
  facilityClasNo?: string
  facilityStateTypecd?: string
  page?: number
  size?: number
  sort?: string[]
}

export type ErpEquipmentMasterListResult = PagedResult<ErpEquipmentMasterResponse>

export async function getErpEquipmentMasterList(
  params: ErpEquipmentMasterListParams = {},
): Promise<ErpEquipmentMasterListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<ErpEquipmentMasterResponse>>(
    '/erp-equipments',
    { params },
  )

  return unwrapList(data)
}
