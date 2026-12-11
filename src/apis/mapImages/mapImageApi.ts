import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type MapImageRequest = components['schemas']['MapImageRequest']
export type MapImageResponse = components['schemas']['MapImageResponse']

export interface MapImageListParams {
  targetType?: 'S' | 'E'
  targetId?: number
  page?: number
  size?: number
  sort?: string[]
}

export type MapImagesResult = PagedResult<MapImageResponse>

export async function getMapImageList(params: MapImageListParams = {}): Promise<MapImagesResult> {
  const { data } = await axiosInstance.get<ApiListResponse<MapImageResponse>>('/map-images', {
    params,
  })

  return unwrapList(data)
}

export async function createMapImage(payload: MapImageRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/map-images', payload)
}

export async function updateMapImage(id: number, payload: MapImageRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/map-images/${id}`, payload)
}

export async function deleteMapImages(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/map-images', {
    data: ids,
  })
}
