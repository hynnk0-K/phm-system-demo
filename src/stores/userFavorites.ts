import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import {
  addUserFavorite,
  getUserFavorites,
  removeUserFavorite,
} from '@/apis/userFavorites/userFavoriteApi'
import { useAuthStore } from '@/stores/auth'

// 로그인 사용자의 즐겨찾기 menuCode 집합을 전역에서 공유한다.
// 사이드바(즐겨찾기 탭)와 PageHeader 별 버튼이 같은 소스를 참조하도록 함.
// 로그인 사용자가 정해지면 캐시를 자동으로 동기화한다.
export const useUserFavoritesStore = defineStore('user-favorites', () => {
  const authStore = useAuthStore()

  const favoriteMenuCodes = ref<Set<string>>(new Set())
  const isLoaded = ref(false)
  const isLoading = ref(false)
  let loadingPromise: Promise<Set<string>> | undefined
  let loadedEmpNo: string | undefined

  const favoriteCount = computed(() => favoriteMenuCodes.value.size)

  function isFavorite(menuCode: string): boolean {
    return favoriteMenuCodes.value.has(menuCode)
  }

  async function loadFavorites(empNo: string, { force = false } = {}): Promise<Set<string>> {
    if (!force && isLoaded.value && loadedEmpNo === empNo) {
      return favoriteMenuCodes.value
    }

    if (loadingPromise && loadedEmpNo === empNo) {
      return loadingPromise
    }

    isLoading.value = true
    loadedEmpNo = empNo
    loadingPromise = getUserFavorites(empNo)
      .then((items) => {
        favoriteMenuCodes.value = new Set(items.map((item) => item.menuCode))
        isLoaded.value = true

        return favoriteMenuCodes.value
      })
      .finally(() => {
        isLoading.value = false
        loadingPromise = undefined
      })

    return loadingPromise
  }

  async function addFavorite(empNo: string, menuCode: string): Promise<void> {
    await addUserFavorite({ empNo, menuCode })

    const next = new Set(favoriteMenuCodes.value)
    next.add(menuCode)
    favoriteMenuCodes.value = next
  }

  async function removeFavorite(empNo: string, menuCode: string): Promise<void> {
    await removeUserFavorite({ empNo, menuCode })

    const next = new Set(favoriteMenuCodes.value)
    next.delete(menuCode)
    favoriteMenuCodes.value = next
  }

  function reset(): void {
    favoriteMenuCodes.value = new Set()
    isLoaded.value = false
    loadedEmpNo = undefined
  }

  watch(
    () => authStore.user?.empNo,
    async (empNo) => {
      if (!empNo) {
        reset()
        return
      }

      try {
        await loadFavorites(empNo)
      } catch {
        // 자동 로드 실패는 silent
      }
    },
    { immediate: true },
  )

  return {
    addFavorite,
    favoriteCount,
    favoriteMenuCodes,
    isFavorite,
    isLoaded,
    isLoading,
    loadFavorites,
    removeFavorite,
    reset,
  }
})
