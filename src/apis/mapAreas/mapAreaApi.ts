import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type MapAreaRequest = components['schemas']['MapAreaRequest']
export type MapAreaResponse = components['schemas']['MapAreaResponse']

export interface MapAreaListParams {
  title?: string
  imageId?: number
  sortOrder?: number
  linkType?: 'MAP_NODE' | 'SENSOR'
  linkId?: number
  // targetType + targetId로 조회하면 해당 타깃의 모든 도면(image)에 걸친 area를 반환
  targetType?: 'S' | 'E'
  targetId?: number
  page?: number
  size?: number
  sort?: string[]
}

export type MapAreasResult = PagedResult<MapAreaResponse>

export async function getMapAreaList(params: MapAreaListParams = {}): Promise<MapAreasResult> {
  const { data } = await axiosInstance.get<ApiListResponse<MapAreaResponse>>('/map-areas', {
    params,
  })

  return unwrapList(data)
}

export async function createMapArea(payload: MapAreaRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/map-areas', payload)
}

export async function updateMapArea(id: number, payload: MapAreaRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/map-areas/${id}`, payload)
}

export async function deleteMapAreas(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/map-areas', {
    data: ids,
  })
}
