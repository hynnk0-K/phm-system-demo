import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type EquipmentDiagFileResponse = components['schemas']['EquipmentDiagFileResponse']
export type EquipmentDiagFileRequest = components['schemas']['EquipmentDiagFileRequest']

type EquipmentDiagFileListApiResponse =
  components['schemas']['ApiResponseListEquipmentDiagFileResponse']

export async function getEquipmentDiagFiles(diagId: number): Promise<EquipmentDiagFileResponse[]> {
  const { data } = await axiosInstance.get<EquipmentDiagFileListApiResponse>(
    `/equipment-diags/${diagId}/files`,
  )

  return data.data ?? []
}

export async function addEquipmentDiagFiles(
  diagId: number,
  payload: EquipmentDiagFileRequest,
): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>(
    `/equipment-diags/${diagId}/files`,
    payload,
  )
}

export async function deleteEquipmentDiagFiles(
  diagId: number,
  mappingIds: number[],
): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>(
    `/equipment-diags/${diagId}/files`,
    { data: mappingIds },
  )
}
