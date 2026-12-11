import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type DiagDataTypeTreeItem = components['schemas']['DiagDataTypeTreeResponse']

type DiagDataTypeTreeListResponse = components['schemas']['ApiResponseListDiagDataTypeTreeResponse']

// 진단타입(DIAG_TYPE) > 데이터타입(DATA_TYPE) 트리 조회
export async function getDiagDataTypeTree(): Promise<DiagDataTypeTreeItem[]> {
  const { data } = await axiosInstance.get<DiagDataTypeTreeListResponse>('/diag-data-types/tree')

  return data.data ?? []
}
