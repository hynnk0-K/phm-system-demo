import type { AxiosProgressEvent } from 'axios'

import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type FileResponse = components['schemas']['FileResponse']
export type UploadProgressHandler = (progress: number) => void
type FileApiResponse = components['schemas']['ApiResponseFileResponse']

function requireFileResponse(response: FileApiResponse): FileResponse {
  if (!response.data) {
    throw new Error('파일 응답 데이터가 없습니다.')
  }

  return response.data
}

export async function uploadFile(
  file: File,
  onUploadProgress?: UploadProgressHandler,
): Promise<FileResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const { data } = await axiosInstance.post<FileApiResponse>('/files', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: createUploadProgressHandler(onUploadProgress),
  })

  return requireFileResponse(data)
}

function createUploadProgressHandler(
  onUploadProgress: UploadProgressHandler | undefined,
): ((progressEvent: AxiosProgressEvent) => void) | undefined {
  if (!onUploadProgress) {
    return undefined
  }

  return (progressEvent) => {
    if (progressEvent.total) {
      onUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100))
    }
  }
}

export async function getFile(fileId: number): Promise<FileResponse> {
  const { data } = await axiosInstance.get<FileApiResponse>(`/files/${fileId}`)

  return requireFileResponse(data)
}

export async function downloadFile(fileId: number): Promise<Blob> {
  const { data } = await axiosInstance.get<Blob>(`/files/${fileId}/download`, {
    responseType: 'blob',
  })

  return data
}
