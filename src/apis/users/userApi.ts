import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type UserResponse = components['schemas']['UserResponse']
export type UserRequest = components['schemas']['UserRequest']

export interface UserListParams {
  empNo?: string
  name?: string
  roleCode?: string
  manageShops?: string[]
  page?: number
  size?: number
  sort?: string[]
}

export type UserListResult = PagedResult<UserResponse>

export async function getUserList(params: UserListParams = {}): Promise<UserListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<UserResponse>>('/users', { params })

  return unwrapList(data)
}

export async function getUser(id: number): Promise<UserResponse | undefined> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseUserResponse']>(
    `/users/${id}`,
  )

  return data.data
}

export async function createUser(payload: UserRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/users', payload)
}

export async function updateUser(id: number, payload: UserRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/users/${id}`, payload)
}

export async function deleteUsers(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/users', {
    data: ids,
  })
}
