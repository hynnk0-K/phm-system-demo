import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menu'
import { useUserFavoritesStore } from '@/stores/userFavorites'
import { callApi } from '@/utils/api/callApi'

// 사용자 즐겨찾기 hook.
// 현재 라우트가 가리키는 메뉴(menuCode) 기준으로 별 버튼 상태/토글을 다룬다.
export function useUserFavorite() {
  const route = useRoute()
  const authStore = useAuthStore()
  const menuStore = useMenuStore()
  const favoritesStore = useUserFavoritesStore()

  const currentMenuCode = computed<string | undefined>(
    () => menuStore.getActiveMenuItem(route.path)?.code,
  )

  const canToggle = computed(
    () => currentMenuCode.value !== undefined && Boolean(authStore.user?.empNo),
  )

  const isFavorite = computed(() => {
    const menuCode = currentMenuCode.value
    return menuCode !== undefined && favoritesStore.isFavorite(menuCode)
  })

  async function toggle(): Promise<void> {
    const menuCode = currentMenuCode.value
    const empNo = authStore.user?.empNo

    if (menuCode === undefined || !empNo) {
      return
    }

    const wasFavorite = favoritesStore.isFavorite(menuCode)

    await callApi(
      () =>
        wasFavorite
          ? favoritesStore.removeFavorite(empNo, menuCode)
          : favoritesStore.addFavorite(empNo, menuCode),
      {
        errorToast: {
          text: wasFavorite ? '즐겨찾기 해제에 실패했습니다.' : '즐겨찾기 추가에 실패했습니다.',
        },
      },
    )
  }

  return {
    canToggle,
    isFavorite,
    toggle,
  }
}
