import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type SensorResponse = components['schemas']['SensorResponse']
export type SensorRequest = components['schemas']['SensorRequest']
export type SensorHistoryResponse = components['schemas']['SensorHistoryResponse']

export interface SensorHistoryListParams {
  page?: number
  size?: number
  sort?: string[]
}

export type SensorHistoryListResult = PagedResult<SensorHistoryResponse>

export interface SensorListParams {
  name?: string
  equipmentId?: number
  equipmentDiagId?: number
  status?: string
  typeCode?: string
  diagTypeCode?: string
  page?: number
  size?: number
  sort?: string[]
}

export type SensorListAllParams = Omit<SensorListParams, 'page' | 'size' | 'sort'>
export type SensorListResult = PagedResult<SensorResponse>

export async function getSensorList(params: SensorListParams = {}): Promise<SensorListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<SensorResponse>>('/sensors', {
    params,
  })

  return unwrapList(data)
}

export async function getSensorListAll(
  params: SensorListAllParams = {},
): Promise<SensorResponse[]> {
  const { data } = await axiosInstance.get<ApiListResponse<SensorResponse>>('/sensors/all', {
    params,
  })

  return data.data ?? []
}

export async function createSensor(payload: SensorRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/sensors', payload)
}

export async function updateSensor(id: number, payload: SensorRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/sensors/${id}`, payload)
}

export async function deleteSensors(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/sensors', {
    data: ids,
  })
}

export async function syncSensorsFromBulk(equipmentDiagIds: number[]): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>(
    '/sensors/sync',
    equipmentDiagIds,
  )
}

export async function getSensorHistoryList(
  id: number,
  params: SensorHistoryListParams = {},
): Promise<SensorHistoryListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<SensorHistoryResponse>>(
    `/sensors/${id}/history`,
    { params },
  )

  return unwrapList(data)
}
