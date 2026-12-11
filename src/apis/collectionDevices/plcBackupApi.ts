import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type CollectionDevicePlcBackupResponse =
  components['schemas']['CollectionDevicePlcBackupResponse']
export type CollectionDevicePlcBackupRequest =
  components['schemas']['CollectionDevicePlcBackupRequest']

export interface CollectionDevicePlcBackupListParams {
  nodeId?: number
  plcId?: string
  location?: string
  plcName?: string
  page?: number
  size?: number
  sort?: string[]
}

export async function getCollectionDevicePlcBackupList(
  params: CollectionDevicePlcBackupListParams = {},
): Promise<PagedResult<CollectionDevicePlcBackupResponse>> {
  const { data } = await axiosInstance.get<ApiListResponse<CollectionDevicePlcBackupResponse>>(
    '/collection-device-plc-backups',
    { params },
  )

  return unwrapList(data)
}

export async function createCollectionDevicePlcBackup(
  payload: CollectionDevicePlcBackupRequest,
): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>(
    '/collection-device-plc-backups',
    payload,
  )
}

export async function updateCollectionDevicePlcBackup(
  id: number,
  payload: CollectionDevicePlcBackupRequest,
): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(
    `/collection-device-plc-backups/${id}`,
    payload,
  )
}

export async function deleteCollectionDevicePlcBackups(ids: number[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>(
    '/collection-device-plc-backups',
    {
      data: ids,
    },
  )
}
