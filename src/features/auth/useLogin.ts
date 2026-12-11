import { ref } from 'vue'

import { login } from '@/apis/auth/authApi'
import { i18n, normalizeLocale, setLocale } from '@/i18n'
import { router } from '@/router'
import { useAuthStore } from '@/stores/auth'
import { getServerErrorMessage, isServerOrNetworkError } from '@/utils/api/callApi'

interface LoginFormValues {
  empNo: string
  password: string
}

export function useLogin() {
  const authStore = useAuthStore()
  const isSubmitting = ref(false)
  const errorMessage = ref('')
  // 첫 로그인 -> 비밀번호 변경
  const requiresPasswordChange = ref(false)

  async function submit(values: LoginFormValues): Promise<void> {
    if (isSubmitting.value) {
      return
    }

    isSubmitting.value = true
    errorMessage.value = ''
    requiresPasswordChange.value = false

    try {
      const response = await login({
        empNo: values.empNo.trim(),
        password: values.password,
      })

      // 서버에 저장된 사용자 언어로 초기화
      if (response.data?.language) {
        await setLocale(normalizeLocale(response.data.language))
      }

      // 첫 로그인 -> 비밀번호 변경
      if (response.data?.isFirstLogin) {
        authStore.clearAuth()
        requiresPasswordChange.value = true
        return
      }

      authStore.setUser(response.data ?? null)

      await router.push('/')
    } catch (error) {
      authStore.clearAuth()
      const fallbackKey = isServerOrNetworkError(error)
        ? 'LOGIN.ERROR_SERVER'
        : 'LOGIN.ERROR_DEFAULT'
      errorMessage.value = getServerErrorMessage(error) ?? i18n.global.t(fallbackKey)
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    errorMessage,
    isSubmitting,
    requiresPasswordChange,
    submit,
  }
}
