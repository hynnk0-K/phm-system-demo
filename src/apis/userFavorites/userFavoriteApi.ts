import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type UserFavoriteRequest = components['schemas']['UserFavoriteRequest']
export type UserFavoriteResponse = components['schemas']['UserFavoriteResponse']
type ApiResponseListUserFavoriteResponse =
  components['schemas']['ApiResponseListUserFavoriteResponse']
type ApiResponseBoolean = components['schemas']['ApiResponseBoolean']
type ApiResponseVoid = components['schemas']['ApiResponseVoid']

export async function getUserFavorites(empNo: string): Promise<UserFavoriteResponse[]> {
  const { data } = await axiosInstance.get<ApiResponseListUserFavoriteResponse>(
    `/user-favorites/${encodeURIComponent(empNo)}`,
  )

  return data.data ?? []
}

export async function checkUserFavorite(empNo: string, menuCode: string): Promise<boolean> {
  const { data } = await axiosInstance.get<ApiResponseBoolean>(
    `/user-favorites/${encodeURIComponent(empNo)}/${encodeURIComponent(menuCode)}`,
  )

  return data.data ?? false
}

export async function addUserFavorite(payload: UserFavoriteRequest): Promise<void> {
  await axiosInstance.post<ApiResponseVoid>('/user-favorites', payload)
}

export async function removeUserFavorite(payload: UserFavoriteRequest): Promise<void> {
  await axiosInstance.delete<ApiResponseVoid>('/user-favorites', { data: payload })
}
