import axios from 'axios'

import { router } from '@/router'
import { useAuthStore } from '@/stores/auth'

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10_000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  paramsSerializer: { indexes: null },
})

// 앱 사용 중 세션 만료 시 자동 로그아웃 처리
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    // SSO 인증 API 실패(400/401/403)는 호출측에서 message를 직접 보여줘야 하므로 전역 처리에서 제외
    const url = error.config?.url ?? ''
    if ((status === 401 || status === 403) && !url.includes('/auth/sso/')) {
      const authStore = useAuthStore()
      authStore.clearAuth()
      router.push({ name: 'login' }).catch((navigationError: unknown) => {
        console.error('로그인 페이지 이동 실패', navigationError)
      })
    }

    return Promise.reject(error)
  },
)
