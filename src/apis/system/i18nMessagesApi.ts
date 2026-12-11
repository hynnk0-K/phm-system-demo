import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'
import { type ApiListResponse, type PagedResult, unwrapList } from '@/apis/types'

export type I18nMessageResponse = components['schemas']['I18nMessageResponse']
export type I18nMessageRequest = components['schemas']['I18nMessageRequest']

export interface I18nMessagesParams {
  category?: string
  lang?: string
  code?: string
  text?: string
  page?: number
  size?: number
  sort?: string[]
}

export type I18nMessagesResult = PagedResult<I18nMessageResponse>

export async function getI18nMessages(
  params: I18nMessagesParams = {},
): Promise<I18nMessagesResult> {
  const { data } = await axiosInstance.get<ApiListResponse<I18nMessageResponse>>('/i18n-messages', {
    params,
  })

  return unwrapList(data)
}

export async function createI18nMessage(payload: I18nMessageRequest): Promise<void> {
  await axiosInstance.post<components['schemas']['ApiResponseVoid']>('/i18n-messages', payload)
}

// lang/code는 불변이며 category/text/description/isUse만 변경된다.
export async function updateI18nMessage(id: number, payload: I18nMessageRequest): Promise<void> {
  await axiosInstance.put<components['schemas']['ApiResponseVoid']>(`/i18n-messages/${id}`, payload)
}

// 코드 기준 소프트 삭제 — 동일 code의 모든 언어 행이 함께 삭제된다.
export async function deleteI18nMessages(codes: string[]): Promise<void> {
  await axiosInstance.delete<components['schemas']['ApiResponseVoid']>('/i18n-messages', {
    data: codes,
  })
}
