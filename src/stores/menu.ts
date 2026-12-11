import { defineStore } from 'pinia'
import { computed } from 'vue'

import type { MenuTreeItem } from '@/apis/menus/menuApi'
import { useAuthStore } from '@/stores/auth'
import { callApi } from '@/utils/api/callApi'
import {
  findActiveMenuChain,
  findActiveMenuItem,
  findMenuChainByCode,
  findMenuChainByNodeId,
} from '@/utils/menu'

export const useMenuStore = defineStore('menu', () => {
  const authStore = useAuthStore()

  const menuItems = computed<MenuTreeItem[]>(() => authStore.user?.menus ?? [])

  // /me는 앱 부팅(main.ts initAuth)·로그인 시 이미 메뉴를 포함해 받아온다.
  // 아직 세션 복원 전이면 한 번 보장한다.
  async function loadMenuTree(): Promise<void> {
    if (authStore.user) {
      return
    }

    await authStore.initAuth()
  }

  // 메뉴 관리에서 추가/수정/삭제 후 헤더 메뉴를 최신화
  async function reload(): Promise<void> {
    await callApi(
      async () => {
        await authStore.refreshUser()
        return true
      },
      { errorToast: { text: '헤더 메뉴를 갱신하지 못했습니다.' } },
    )
  }

  function getActiveMenuItem(path: string): MenuTreeItem | undefined {
    return findActiveMenuItem(menuItems.value, path)
  }

  function getActiveMenuChain(path: string): MenuTreeItem[] {
    return findActiveMenuChain(menuItems.value, path)
  }

  function getMenuChainByCode(menuCode: string): MenuTreeItem[] {
    return findMenuChainByCode(menuItems.value, menuCode)
  }

  function getMenuChainByNodeId(nodeId: number): MenuTreeItem[] {
    return findMenuChainByNodeId(menuItems.value, nodeId)
  }

  return {
    getActiveMenuChain,
    getActiveMenuItem,
    getMenuChainByCode,
    getMenuChainByNodeId,
    loadMenuTree,
    reload,
    menuItems,
  }
})
