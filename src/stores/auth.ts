import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { getMe, type LoginResponse } from '@/apis/auth/authApi'
import { getStorageItem, removeStorageItem, setStorageItem, STORAGE_KEYS } from '@/utils/storage'

export function shouldRestoreSession(): boolean {
  return getStorageItem(STORAGE_KEYS.hasSession) === '1'
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<LoginResponse | null>(null)

  const isAuthenticated = computed(() => user.value !== null)
  const userName = computed(() => user.value?.name ?? user.value?.empNo ?? '')
  // 역할은 ADMIN / USER 두 가지로 정리한다. 서버에 SUPER_ADMIN 계정이 남아 있는 동안은 ADMIN 과 같이 본다.
  const isAdmin = computed(() => ['ADMIN', 'SUPER_ADMIN'].includes(user.value?.roleCode ?? ''))

  function setUser(nextUser: LoginResponse | null): void {
    user.value = nextUser
    // 로그인 이력 힌트 동기화: 다음 부팅에서 세션 복원(/me) 시도 여부를 결정
    if (nextUser) {
      setStorageItem(STORAGE_KEYS.hasSession, '1')
    } else {
      removeStorageItem(STORAGE_KEYS.hasSession)
    }
  }

  function clearAuth(): void {
    setUser(null)
  }

  // /me를 받아 user(메뉴 트리 포함)를 설정
  // (메뉴 관리 후 헤더 갱신 등에서 일시 오류로 로그아웃되지 않게 하기 위함)
  async function refreshUser(): Promise<void> {
    const response = await getMe()
    setUser(response.data ?? null)
  }

  // 새로고침 시 세션 복원
  // refreshUser와 동일하되 실패(401 등)는 미인증으로 처리
  async function initAuth(): Promise<void> {
    try {
      await refreshUser()
    } catch {
      clearAuth()
    }
  }

  return {
    clearAuth,
    initAuth,
    isAdmin,
    isAuthenticated,
    refreshUser,
    setUser,
    user,
    userName,
  }
})
