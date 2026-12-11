import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type LoginHistoryResponse = components['schemas']['LoginHistoryResponse']

export interface LoginHistoryListParams {
  /** 사용자 사번 */
  empNo?: string
  /** 인증 유형 (LOCAL / SSO) */
  loginType?: string
  /** 결과 (SUCCESS / FAILED / LOGOUT) */
  result?: string
  /** 기록 시작 (inclusive, ISO-8601) */
  startAt?: string
  /** 기록 종료 (inclusive, ISO-8601) */
  endAt?: string
  page?: number
  size?: number
  sort?: string[]
}

export type LoginHistoryListResult = PagedResult<LoginHistoryResponse>

export async function getLoginHistoryList(
  params: LoginHistoryListParams = {},
): Promise<LoginHistoryListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<LoginHistoryResponse>>(
    '/login-histories',
    { params },
  )

  return unwrapList(data)
}
