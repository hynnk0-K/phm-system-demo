import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type SensorBulkResponse = components['schemas']['SensorBulkResponse'] & {
  sublineId?: number
  sublineName?: string
  unitName?: string
}
export type SensorBulkRequest = components['schemas']['SensorBulkRequest'] & {
  sublineId?: number
  unitName?: string
}
export type SensorBulkHistoryResponse = components['schemas']['SensorBulkHistoryResponse']

export interface SensorBulkHistoryListParams {
  page?: number
  size?: number
  sort?: string[]
}

export type SensorBulkHistoryListResult = PagedResult<SensorBulkHistoryResponse>

export interface SensorBulkListParams {
  missingForDiagId?: number
  unassigned?: boolean
  mainlineId?: number
  sublineId?: number
  stationId?: number
  unitId?: number
  equipmentId?: number
  /** 센서 한글명 (부분 일치) */
  nameKo?: string
  /** 진단 유형 코드 (EquipmentDiag 매칭 키) */
  diagTypeCode?: string
  /** 센서 유형 코드 */
  typeCode?: string
  /** 타입 속성 */
  typeAttribute?: string
  /** 보조 속성 */
  secondaryAttribute?: string
  page?: number
  size?: number
  sort?: string[]
}

export type SensorBulkListResult = PagedResult<SensorBulkResponse>

export interface SensorBulkExcelExportParams {
  nameKo?: string
  diagTypeCode?: string
  typeCode?: string
  typeAttribute?: string
  secondaryAttribute?: string
  template?: boolean
}

export async function getSensorBulkList(
  params: SensorBulkListParams = {},
): Promise<SensorBulkListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<SensorBulkResponse>>('/sensor-bulks', {
    params,
  })
  return unwrapList(data)
}

export async function createSensorBulk(payload: SensorBulkRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/sensor-bulks', payload)
}

export async function updateSensorBulk(id: number, payload: SensorBulkRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/sensor-bulks/${id}`, payload)
}

export async function deleteSensorBulk(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/sensor-bulks', {
    data: ids,
  })
}

export async function syncSensorBulksToSensors(ids: number[]): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>(
    '/sensor-bulks/sync-to-sensors',
    ids,
  )
}

export async function exportSensorBulkExcel(
  params: SensorBulkExcelExportParams = {},
): Promise<Blob> {
  const { data } = await axiosInstance.get<Blob>('/sensor-bulks/export/excel', {
    params,
    responseType: 'blob',
  })

  return data
}

export async function importSensorBulkExcel(file: File): Promise<void> {
  const formData = new FormData()
  formData.append('file', file)

  await axiosInstance.post('/sensor-bulks/import/excel', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}

export async function getSensorBulkHistoryList(
  id: number,
  params: SensorBulkHistoryListParams = {},
): Promise<SensorBulkHistoryListResult> {
  const { data } = await axiosInstance.get<ApiListResponse<SensorBulkHistoryResponse>>(
    `/sensor-bulks/${id}/history`,
    { params },
  )

  return unwrapList(data)
}
