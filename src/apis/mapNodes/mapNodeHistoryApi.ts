import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type MapNodeHistoryResponse = components['schemas']['MapNodeHistoryResponse']

export interface MapNodeHistoryListParams {
  /** 노드 ID */
  nodeId?: number
  /** 이력 타입 (UPDATE, DELETE) */
  historyType?: string
  /** 변경일시 시작 (ISO-8601) */
  changedFrom?: string
  /** 변경일시 종료 (ISO-8601) */
  changedTo?: string
  page?: number
  size?: number
  sort?: string[]
}

export type MapNodeHistoryListResult = PagedResult<MapNodeHistoryResponse>

export async function getMapNodeHistoryList(
  params: MapNodeHistoryListParams = {},
): Promise<MapNodeHistoryListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<MapNodeHistoryResponse>>(
    '/map-node-histories',
    { params },
  )

  return unwrapList(data)
}
