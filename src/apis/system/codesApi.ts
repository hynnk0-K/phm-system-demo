import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type CodeResponse = components['schemas']['CodeResponse']
export type CodeRequest = components['schemas']['CodeRequest']
export type CodeGroupResponse = components['schemas']['CodeGroupResponse']
export type CodeGroupRequest = components['schemas']['CodeGroupRequest']

export interface CodesParams {
  groupCode?: string
  code?: string
  i18nCode?: string
  page?: number
  size?: number
  sort?: string[]
}

export type CodesResult = PagedResult<CodeResponse>

export interface CodeGroupsParams {
  code?: string
  i18nCode?: string
  page?: number
  size?: number
}

export type CodeGroupsResult = PagedResult<CodeGroupResponse>

export async function getCodes(params: CodesParams = {}): Promise<CodesResult> {
  const { data } = await axiosInstance.get<ApiListResponse<CodeResponse>>('/codes', { params })

  return unwrapList(data)
}

// 그룹코드별 공통코드 전체 목록 (페이지네이션 없음)
export async function getCodeListByGroupCode(groupCode: string): Promise<CodeResponse[]> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseListCodeResponse']>(
    `/codes/group/${groupCode}`,
  )

  return data.data ?? []
}

export async function getCodeGroups(params: CodeGroupsParams = {}): Promise<CodeGroupsResult> {
  const { data } = await axiosInstance.get<ApiListResponse<CodeGroupResponse>>('/code-groups', {
    params,
  })

  return unwrapList(data)
}

export async function createCode(payload: CodeRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/codes', payload)
}

export async function updateCode(id: number, payload: CodeRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/codes/${id}`, payload)
}

export async function deleteCodes(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/codes', {
    data: ids,
  })
}

export async function createCodeGroup(payload: CodeGroupRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/code-groups', payload)
}

export async function updateCodeGroup(id: number, payload: CodeGroupRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/code-groups/${id}`, payload)
}

export async function deleteCodeGroups(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/code-groups', {
    data: ids,
  })
}
