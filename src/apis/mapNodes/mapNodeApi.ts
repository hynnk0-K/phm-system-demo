import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'
import type { HealthStatus } from '@/constants/healthStatus'

export type MapNodeTreeListResponse = components['schemas']['ApiResponseListMapNodeTreeResponse']
export type MapNodeTreeItem = components['schemas']['MapNodeTreeResponse']
export type MapNodeResponse = components['schemas']['MapNodeResponse']
export type MapNodeRequest = components['schemas']['MapNodeRequest']

export interface MapNodeQueryParams {
  name?: string
  nodeType?: string
  parentId?: number
  code?: string
  isUse?: boolean
}

export interface MapNodeListParams extends MapNodeQueryParams {
  hasEquipment?: boolean
  page?: number
  size?: number
  sort?: string[]
}

export interface MapNodeTreeParams extends MapNodeQueryParams {
  diagTypeCode?: string[]
  status?: HealthStatus[]
  includeEquipment?: boolean
  hasEquipment?: boolean
  // 백엔드에 추가된 파라미터(대시보드 맵 관리에서 사용). 생성 타입(schema.ts)에 아직 없어 직접 둔다.
  excludeInit?: boolean
}

interface MapNodeTreeRequestParams extends MapNodeQueryParams {
  diagTypeCode?: string
  status?: string
  includeEquipment?: boolean
  hasEquipment?: boolean
  excludeInit?: boolean
}

export type MapNodesResult = PagedResult<MapNodeResponse>

export async function getMapNodeList(params: MapNodeListParams = {}): Promise<MapNodesResult> {
  const { data } = await axiosInstance.get<ApiListResponse<MapNodeResponse>>('/map-nodes', {
    params,
  })

  return unwrapList(data)
}

export async function getMapNodeTree(params: MapNodeTreeParams = {}): Promise<MapNodeTreeItem[]> {
  const { data } = await axiosInstance.get<MapNodeTreeListResponse>('/map-nodes/tree', {
    params: serializeMapNodeTreeParams(params),
  })

  return data.data ?? []
}

function serializeMapNodeTreeParams(params: MapNodeTreeParams): MapNodeTreeRequestParams {
  return {
    ...params,
    diagTypeCode: params.diagTypeCode?.join(','),
    status: params.status?.join(','),
  }
}

export async function createMapNode(payload: MapNodeRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/map-nodes', payload)
}

export async function updateMapNode(id: number, payload: MapNodeRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/map-nodes/${id}`, payload)
}

export async function deleteMapNodes(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/map-nodes', {
    data: ids,
  })
}
