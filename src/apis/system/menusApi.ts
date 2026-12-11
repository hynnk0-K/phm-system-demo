import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type MenuResponse = components['schemas']['MenuResponse']
export type MenuTreeResponse = components['schemas']['MenuTreeResponse']
export type MenuRequest = components['schemas']['MenuRequest']

export interface MenusParams {
  code?: string
  i18nCode?: string
  menuType?: string
  page?: number
  size?: number
  sort?: string[]
}

export type MenusResult = PagedResult<MenuResponse>

export async function getMenuList(params: MenusParams = {}): Promise<MenusResult> {
  const { data } = await axiosInstance.get<ApiListResponse<MenuResponse>>('/menus', { params })

  return unwrapList(data)
}

// 메뉴 트리(계층 구조). 하위 메뉴 목록을 부모 코드 기준으로 뽑을 때 사용한다.
export async function getMenuTree(): Promise<MenuTreeResponse[]> {
  const { data } =
    await axiosInstance.get<components['schemas']['ApiResponseListMenuTreeResponse']>('/menus/tree')

  return data.data ?? []
}

export async function createMenu(payload: MenuRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/menus', payload)
}

export async function updateMenu(id: number, payload: MenuRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/menus/${id}`, payload)
}

export async function deleteMenus(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/menus', {
    data: ids,
  })
}
