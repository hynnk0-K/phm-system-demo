import { axiosInstance } from '@/apis/axios'
import type { UploadProgressHandler } from '@/apis/files/fileApi'
import { uploadFile } from '@/apis/files/fileApi'

export interface ManualResponse {
  id: number
  originalName: string
}

export interface CreateManualRequest {
  fileId: number
  sortOrder: number
}

interface ApiResponseManualListResponse {
  data?: ManualResponse[]
}

export async function getManualList(): Promise<ManualResponse[]> {
  const { data } = await axiosInstance.get<ApiResponseManualListResponse>('/manuals')

  return data.data ?? []
}

export async function createManual(payload: CreateManualRequest): Promise<void> {
  await axiosInstance.post('/manuals', payload)
}

export async function deleteManuals(manualIds: number[]): Promise<void> {
  await axiosInstance.delete('/manuals', {
    data: manualIds,
  })
}

/** POST /files 로 받은 id를 fileId 로 넣어 매뉴얼만 등록 */
export async function uploadManual(
  file: File,
  sortOrder: number,
  onUploadProgress?: UploadProgressHandler,
): Promise<void> {
  const uploadedFile = await uploadFile(file, onUploadProgress)

  await createManual({ fileId: uploadedFile.id, sortOrder })
}

export async function fetchManualPreview(manualId: number): Promise<Blob> {
  const { data } = await axiosInstance.get<Blob>(`/manuals/${manualId}/preview`, {
    responseType: 'blob',
  })

  return data
}
