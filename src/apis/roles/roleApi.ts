import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type RoleResponse = components['schemas']['RoleResponse']

// 역할 목록 (페이지네이션 없는 단순 조회)
export async function getRoleList(): Promise<RoleResponse[]> {
  const { data } =
    await axiosInstance.get<components['schemas']['ApiResponseListRoleResponse']>('/roles')

  return data.data ?? []
}
