import { axiosInstance } from '@/apis/axios'
import type { UploadProgressHandler } from '@/apis/files/fileApi'
import { uploadFile } from '@/apis/files/fileApi'
import type { components } from '@/apis/generated'

export type EquipmentManualResponse = components['schemas']['ManualResponse']
export type EquipmentManualRequest = components['schemas']['ManualRequest']

type EquipmentManualListResponse = components['schemas']['ApiResponseListManualResponse']

export async function getEquipmentManualList(
  equipmentId: number,
): Promise<EquipmentManualResponse[]> {
  const { data } = await axiosInstance.get<EquipmentManualListResponse>(
    `/equipments/${equipmentId}/manuals`,
  )

  return data.data ?? []
}

export async function createEquipmentManual(
  equipmentId: number,
  payload: EquipmentManualRequest,
): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>(
    `/equipments/${equipmentId}/manuals`,
    payload,
  )
}

export async function deleteEquipmentManuals(
  equipmentId: number,
  manualIds: number[],
): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>(
    `/equipments/${equipmentId}/manuals`,
    {
      data: manualIds,
    },
  )
}

export async function uploadEquipmentManual(
  equipmentId: number,
  file: File,
  sortOrder: number,
  onUploadProgress?: UploadProgressHandler,
): Promise<void> {
  const uploadedFile = await uploadFile(file, onUploadProgress)

  await createEquipmentManual(equipmentId, {
    fileId: uploadedFile.id,
    sortOrder,
  })
}

export async function fetchEquipmentManualPreview(
  equipmentId: number,
  manualId: number,
): Promise<Blob> {
  const { data } = await axiosInstance.get<Blob>(
    `/equipments/${equipmentId}/manuals/${manualId}/preview`,
    {
      responseType: 'blob',
    },
  )

  return data
}
