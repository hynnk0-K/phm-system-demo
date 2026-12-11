import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type CreateErpNotiRequest = components['schemas']['CreateErpNotiRequest']
export type UpdateErpNotiRequest = components['schemas']['UpdateErpNotiRequest']
export type ErpNotiResponse = components['schemas']['ErpNotiResponse']
export type JudgeErpNotiVerdictRequest = components['schemas']['JudgeErpNotiVerdictRequest']
export type ErpNotiFileResponse = components['schemas']['ErpNotiFileResponse']
export type SapNotiDetailResult = components['schemas']['SapNotiDetailResult']
export type SapOrderDetailResult = components['schemas']['SapOrderDetailResult']

export interface ErpNotiListParams {
  shopIds?: number[]
  mainlineIds?: number[]
  subLineIds?: number[]
  stationIds?: number[]
  equipmentIds?: number[]
  alarmLevels?: string[]
  diagTypeCodes?: string[]
  dataTypeCodes?: string[]
  notiTypes?: string[]
  notiCategories?: string[]
  diagKeywords?: string[]
  statusTexts?: string[]
  reqStatuses?: string[]
  phases?: string[]
  orderStatuses?: string[]
  fromDate?: string
  toDate?: string
  alarmId?: number
  page?: number
  size?: number
  sort?: string[]
}

export type ErpNotiListResult = PagedResult<ErpNotiResponse>

// 노티(통지) 목록 조회 (페이징) — 통지/오더 이력 화면용
export async function getErpNotiList(params: ErpNotiListParams = {}): Promise<ErpNotiListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<ErpNotiResponse>>('/erp-notis', {
    params,
  })

  return unwrapList(data)
}

// 통지/오더 이력 엑셀 내보내기 — 목록과 동일한 필터로 xlsx 파일(blob) 반환
export type ErpNotiExcelExportParams = Omit<ErpNotiListParams, 'page' | 'size' | 'sort'>

export async function exportErpNotiExcel(params: ErpNotiExcelExportParams = {}): Promise<Blob> {
  const { data } = await axiosInstance.get<Blob>('/erp-notis/export/excel', {
    params,
    responseType: 'blob',
  })

  return data
}

// 노티 단건 조회 (통지 번호 QMNUM 기준)
export async function getErpNoti(notiNumber: string): Promise<ErpNotiResponse | undefined> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseErpNotiResponse']>(
    `/erp-notis/${notiNumber}`,
  )

  return data.data
}

// SAP 노티 상세(노티리스트) 조회 — 통지 번호(QMNUM) 기준
export async function getSapNotiDetail(
  notiNumber: string,
): Promise<SapNotiDetailResult | undefined> {
  const { data } = await axiosInstance.get<components['schemas']['ApiResponseSapNotiDetailResult']>(
    `/erp-notis/${notiNumber}/sap-detail`,
  )

  return data.data
}

// SAP 오더 상세(오더리스트) 조회 — PM 오더 번호(AUFNR) 기준
export async function getSapOrderDetail(
  orderNo: string,
): Promise<SapOrderDetailResult | undefined> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseSapOrderDetailResult']
  >(`/erp-pm-orders/${orderNo}/sap-detail`)

  return data.data
}

// 노티(SAP 통지) 생성 — 알람 기반 통지 요청. 생성된 노티 식별자(문자열) 반환
export async function createErpNoti(payload: CreateErpNotiRequest): Promise<string | undefined> {
  const { data } = await axiosInstance.post<components['schemas']['ApiResponseString']>(
    '/erp-notis',
    payload,
  )

  return data.data
}

// 노티(SAP 통지) 수정 — 통지번호(QMNUM) 기준. 첨부파일은 이 요청에 포함되지 않음
export async function updateErpNoti(
  notiNumber: string,
  payload: UpdateErpNotiRequest,
): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(
    `/erp-notis/${notiNumber}`,
    payload,
  )
}

// 노티 첨부파일 목록 조회 (notiId=erp_noti.id 기준) — 업로드 일시/업로더 포함
export async function getErpNotiFiles(notiId: number): Promise<ErpNotiFileResponse[]> {
  const { data } = await axiosInstance.get<
    components['schemas']['ApiResponseListErpNotiFileResponse']
  >(`/erp-notis/${notiId}/files`)

  return data.data ?? []
}

// 노티 첨부파일 매핑 추가 (notiId=erp_noti.id 기준)
export async function addErpNotiFiles(notiId: number, fileIds: number[]): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>(`/erp-notis/${notiId}/files`, {
    fileIds,
  })
}

// 노티 첨부파일 매핑 삭제 (notiId=erp_noti.id 기준, 삭제할 fileId 배열)
export async function deleteErpNotiFiles(notiId: number, fileIds: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>(
    `/erp-notis/${notiId}/files`,
    { data: fileIds },
  )
}

// 진성/가성 판정 입력 — 노티/오더 완료 후 (notiNumber=QMNUM 기준)
export async function judgeErpNotiVerdict(
  notiNumber: string,
  payload: JudgeErpNotiVerdictRequest,
): Promise<void> {
  await axiosInstance.patch<components['schemas']['ApiResponseVoid']>(
    `/erp-notis/${notiNumber}/verdict`,
    payload,
  )
}
