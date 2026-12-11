import { onActivated, onDeactivated, watch } from 'vue'

import { useRefreshStore } from '@/stores/refresh'

/**
 * 헤더의 새로고침 주기/수동 새로고침에 맞춰 콜백을 실행한다.
 * 페이지/컴포넌트의 데이터 재조회 함수를 등록
 * 초기 마운트 시에는 실행 X
 */
export function useAutoRefresh(onRefresh: () => void | Promise<unknown>): void {
  const refreshStore = useRefreshStore()
  let active = true
  onActivated(() => {
    active = true
  })
  onDeactivated(() => {
    active = false
  })

  watch(
    () => refreshStore.tick,
    async () => {
      if (!active) return
      refreshStore.beginRefresh()
      try {
        await onRefresh()
      } finally {
        refreshStore.finishRefresh()
      }
    },
    { flush: 'sync' },
  )
}
