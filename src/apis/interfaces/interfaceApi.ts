import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type InfoInterfaceResponse = components['schemas']['InfoInterfaceResponse']
export type InfoInterfaceRequest = components['schemas']['InfoInterfaceRequest']
export type ConnectionTestRequest = components['schemas']['ConnectionTestRequest']

export interface InfoInterfaceListParams {
  /** 구분 (EQUIPMENT_DIAG_TYPE: VM | PLCM) */
  category?: string
  /** 코드 검색어 */
  code?: string
  /** 인터페이스명 검색어 */
  name?: string
  /** 인터페이스유형코드 */
  typeCode?: string
  /** 진단유형코드 */
  diagTypeCode?: string
  page?: number
  size?: number
  sort?: string[]
}

export type InfoInterfaceListResult = PagedResult<InfoInterfaceResponse>

export async function getInfoInterfaceList(
  params: InfoInterfaceListParams = {},
): Promise<InfoInterfaceListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<InfoInterfaceResponse>>('/interfaces', {
    params,
  })

  return unwrapList(data)
}

export async function createInfoInterface(payload: InfoInterfaceRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/interfaces', payload)
}

export async function updateInfoInterface(
  id: number,
  payload: InfoInterfaceRequest,
): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/interfaces/${id}`, payload)
}

export async function deleteInfoInterfaces(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/interfaces', {
    data: ids,
  })
}

export async function checkInfoInterfaceConnection(
  payload: ConnectionTestRequest,
): Promise<boolean> {
  const { data } = await axiosInstance.post<components['schemas']['ApiResponseBoolean']>(
    '/interfaces/check',
    payload,
  )
  return data.data ?? false
}
