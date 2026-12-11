import { axiosInstance } from '@/apis/axios'
import type { components, operations } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type DashboardOverviewResponse = components['schemas']['DashboardOverviewResponse']
export type StationPageResponse = components['schemas']['StationPageResponse']
export type DiagStatusCountResult = components['schemas']['DiagStatusCountResult']
export type StationEquipmentDiagStatusResult = components['schemas']['EquipmentDiagStatusResult']
export type StationDiagStatusResult = components['schemas']['StationDiagStatusResult']
export type StationUnitResult = components['schemas']['UnitDiagStatusResult']
export type StationUnitsResult = components['schemas']['StationUnitDiagStatusResult']

export async function getStationUnits(stationNodeId: number): Promise<StationUnitsResult> {
  const { data } = await axiosInstance.get<{ data: StationUnitsResult }>(
    `/dashboard/station/${stationNodeId}/units`,
  )
  return data.data
}
export type SublineStationDiagStatusResult = components['schemas']['SublineStationDiagStatusResult']
export type EquipmentStatusDetailResponse = components['schemas']['EquipmentStatusDetailResponse']
export type DiagTypeEquipmentCountResponse = components['schemas']['DiagTypeEquipmentCountResponse']
export type AlarmDailySummaryResult = components['schemas']['AlarmDailySummaryResult']
export type AlarmHourlyCount = components['schemas']['AlarmHourlyCount']
export type DiagTypeDailyCount = components['schemas']['DiagTypeDailyCount']
export type EquipmentTreeResponse = components['schemas']['EquipmentTreeResponse']
export type DetailNodeResponse = components['schemas']['DetailNodeResponse']
export type DetailEquipmentResponse = components['schemas']['DetailEquipmentResponse']
export type DetailSensorResponse = components['schemas']['DetailSensorResponse']
export type PlantMapImageResponse = components['schemas']['PlantMapImageResponse']
export type PlantMapAreaResponse = components['schemas']['PlantMapAreaResponse']
export type ProcessAreaResponse = components['schemas']['ProcessAreaResponse']
export type DiagTypeSensorStatusResponse = components['schemas']['DiagTypeSensorStatusResponse']
export type Pm40OverviewResponse = components['schemas']['Pm40OverviewResponse']
export type DiagnosisSummary = components['schemas']['DiagnosisSummary']
export type NotiSummary = components['schemas']['NotiSummary']
export type NgBreakdownItem = components['schemas']['NgBreakdownItem']

// 공장별로 빌드 시 .env / Docker ARG / CI 변수로 주입. 미주입 시 SHOP fallback.
const NODE_TYPE = import.meta.env.VITE_GROUP_NODE_TYPE ?? 'SHOP'

// 그룹 기준. 화면 계층에 맞춰 넘긴다. (생성 타입엔 SHOP|MAINLINE만 있지만 서브라인 화면은 SUBLINE을 쓴다)
export type GroupNodeType = 'SHOP' | 'MAINLINE' | 'SUBLINE'

interface GroupNodeQuery {
  /** 그룹 기준 (미지정 시 빌드 환경값 VITE_GROUP_NODE_TYPE) */
  nodeType?: GroupNodeType
  /** 특정 그룹 노드 ID (미지정 시 전체) */
  nodeId?: number
}

function toGroupNodeParams(query: GroupNodeQuery) {
  return { ...query, nodeType: query.nodeType ?? NODE_TYPE }
}

export async function getDashboardOverview(
  query: GroupNodeQuery = {},
): Promise<DashboardOverviewResponse[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListDashboardOverviewResponse']
  >('/dashboard/overview', {
    params: toGroupNodeParams(query),
  })

  return data.data ?? []
}

export async function getAlarmDailySummary(
  query: GroupNodeQuery = {},
): Promise<AlarmDailySummaryResult> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseAlarmDailySummaryResult']
  >('/dashboard/alarm/daily-summary', {
    params: toGroupNodeParams(query),
  })

  return data.data ?? {}
}

export async function getEquipmentTree(
  id: number,
  query: { status?: string } = {},
): Promise<EquipmentTreeResponse> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseEquipmentTreeResponse']
  >(`/dashboard/equipment-tree/${id}`, { params: query })

  return data.data ?? {}
}

type StationPageParams = NonNullable<operations['getStationPage']['parameters']['query']>

export async function getStationPage(
  params: StationPageParams = {},
): Promise<PagedResult<StationPageResponse>> {
  const { data } = await axiosInstance.get<ApiListResponse<StationPageResponse>>(
    '/dashboard/stations',
    { params },
  )

  return unwrapList(data)
}

// 서브라인 하위 스테이션들의 상태(ST)/예지보전(PDM) 진단 카운트 목록
export async function getSublineStationDiagStatus(
  sublineNodeId: number,
): Promise<SublineStationDiagStatusResult> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseSublineStationDiagStatusResult']
  >(`/dashboard/subline/${sublineNodeId}/stations`)

  return data.data ?? {}
}

export type DashboardEquipmentResponse = components['schemas']['DashboardEquipmentResponse']
type DashboardEquipmentListParams = NonNullable<
  operations['getDashboardEquipmentList']['parameters']['query']
>

// 그룹 카운트의 설비 탭: 설비 한 대당 한 행을 반환한다.
export async function getDashboardEquipmentList(
  params: DashboardEquipmentListParams = {},
): Promise<PagedResult<DashboardEquipmentResponse>> {
  const { data } = await axiosInstance.get<ApiListResponse<DashboardEquipmentResponse>>(
    '/dashboard/equipments',
    { params },
  )
  return unwrapList(data)
}

// generated 스펙(getEquipmentStatusDetail query)에서 그대로 파생
type EquipmentStatusDetailParams = NonNullable<
  operations['getEquipmentStatusDetail']['parameters']['query']
>

// 상태별 설비진단 다이얼로그 목록. 종합현황/메인라인의 상태 카드 클릭 시 사용한다.
export async function getEquipmentStatusDetail(
  params: EquipmentStatusDetailParams = {},
): Promise<PagedResult<EquipmentStatusDetailResponse>> {
  const { data } = await axiosInstance.get<ApiListResponse<EquipmentStatusDetailResponse>>(
    '/dashboard/equipment-status-detail',
    { params },
  )

  return unwrapList(data)
}

export async function getPlantMap(id: number): Promise<PlantMapImageResponse[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListPlantMapImageResponse']
  >(`/dashboard/plant-map/${id}`)

  return data.data ?? []
}

export type PlantMapMarkerParams = NonNullable<
  operations['getPlantMapMarkers']['parameters']['query']
>

// 설비 상태(파라미터) 데이터 조회
export async function getPlantMapMarkers(
  equipmentId: number,
  params: PlantMapMarkerParams = {},
): Promise<PlantMapAreaResponse[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListPlantMapAreaResponse']
  >(`/dashboard/plant-map/${equipmentId}/status`, { params })

  return data.data ?? []
}

export async function getProcessArea(id: number): Promise<ProcessAreaResponse> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseProcessAreaResponse']>(
    `/dashboard/process-area/${id}`,
  )

  return data.data ?? {}
}

// PM4.0 종합현황 KPI (진단목록/PM40 목록/NG 비율·내역). nodeId 미지정 시 전체 집계.
export async function getPm40Overview(query: GroupNodeQuery = {}): Promise<Pm40OverviewResponse> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponsePm40OverviewResponse']
  >('/dashboard/pm40-overview', { params: { ...query } })

  return data.data ?? {}
}
