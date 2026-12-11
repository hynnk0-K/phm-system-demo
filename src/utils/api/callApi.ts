import axios from 'axios'
import type { Ref } from 'vue'

import { toast } from '@/utils/toast'

export interface ToastPayload {
  text?: string
  title?: string
}

export interface CallApiOptions {
  loading?: Ref<boolean>
  successToast?: ToastPayload | false
  errorToast?: ToastPayload | false
}

function hasToastBody(payload: ToastPayload): boolean {
  return Boolean(payload.text?.trim() || payload.title?.trim())
}

// 서버 공통 응답 { status, code, message } 에서 사용자에게 보여줄 메시지를 추출
export function getServerErrorMessage(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) {
    return undefined
  }

  const message = (error.response?.data as { message?: unknown } | undefined)?.message

  return typeof message === 'string' && message.trim() ? message : undefined
}

// 서버 장애(5xx) 또는 네트워크/타임아웃 등 클라이언트 입력과 무관한 에러인지 판별
export function isServerOrNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false
  }

  // 응답 자체를 못 받은 경우(네트워크 단절, 타임아웃 등)
  if (!error.response) {
    return true
  }

  return error.response.status >= 500
}

/**
 * API 호출 공통: 로딩 ref, 성공/실패 토스트(옵션)
 */
export async function callApi<T>(
  fn: () => Promise<T>,
  options: CallApiOptions = {},
): Promise<T | undefined> {
  const { loading, successToast, errorToast } = options

  if (loading) {
    loading.value = true
  }

  try {
    const data = await fn()

    if (successToast && hasToastBody(successToast)) {
      toast.success(successToast.text, { title: successToast.title })
    }

    return data
  } catch (error) {
    console.error(error)

    if (errorToast !== false) {
      // 우선순위: 서버 응답 message → 호출측 텍스트(폴백) → 기본 문구
      const serverMessage = getServerErrorMessage(error)
      const text = serverMessage ?? errorToast?.text ?? '데이터를 불러오지 못했습니다.'
      const title = errorToast?.title ?? '오류'

      toast.error(text, { title })
    }

    return undefined
  } finally {
    if (loading) {
      loading.value = false
    }
  }
}
