import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type AuditLogResponse = components['schemas']['AuditLogResponse']

export interface AuditLogListParams {
  /** 대상자 사번 */
  empNo?: string
  /** 행위 유형 (ROLE_CHANGE / PASSWORD_CHANGE 등) */
  actionType?: string
  /** 행위자 사번 */
  actorId?: string
  /** 기록 시작 (inclusive, ISO-8601) */
  startAt?: string
  /** 기록 종료 (inclusive, ISO-8601) */
  endAt?: string
  page?: number
  size?: number
  sort?: string[]
}

export type AuditLogListResult = PagedResult<AuditLogResponse>

export async function getAuditLogList(
  params: AuditLogListParams = {},
): Promise<AuditLogListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<AuditLogResponse>>('/audit-logs', {
    params,
  })

  return unwrapList(data)
}
