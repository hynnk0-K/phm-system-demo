import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

// 헤더의 새로고침 주기/수동 새로고침을 앱 전역에서 공유하는 store
// 페이지는 useAutoRefresh(fn)으로 tick 변화에 맞춰 데이터를 재조회한다.
export const useRefreshStore = defineStore('refresh', () => {
  // 새로고침 주기(초) 0이면 자동 새로고침 비활성
  const intervalSec = ref(30)
  // 새로고침 신호
  const tick = ref(0)
  const remainingSec = ref(0)
  // 마지막으로 조회 API의 성공 응답을 받은 시각
  const lastUpdatedAt = ref<number>()
  const pendingRequests = ref(0)
  const isRefreshing = computed(() => pendingRequests.value > 0)

  function beginRefresh(): void {
    pendingRequests.value += 1
  }

  function finishRefresh(): void {
    pendingRequests.value -= 1
  }

  function markUpdated(): void {
    lastUpdatedAt.value = Date.now()
  }

  let timerId: ReturnType<typeof setInterval> | undefined

  function refreshNow(): void {
    if (isRefreshing.value) return
    if (timerId !== undefined) {
      remainingSec.value = intervalSec.value
    }
    tick.value += 1
  }

  function stopTimer(): void {
    if (timerId !== undefined) {
      clearInterval(timerId)
      timerId = undefined
    }
    remainingSec.value = 0
  }

  function startTimer(): void {
    stopTimer()

    if (intervalSec.value > 0) {
      remainingSec.value = intervalSec.value
      timerId = setInterval(() => {
        remainingSec.value = Math.max(0, remainingSec.value - 1)
        if (remainingSec.value === 0) refreshNow()
      }, 1000)
    }
  }

  function setIntervalSec(sec: number): void {
    intervalSec.value = sec
    startTimer()
  }

  return {
    intervalSec,
    tick,
    remainingSec,
    lastUpdatedAt,
    isRefreshing,
    beginRefresh,
    finishRefresh,
    markUpdated,
    refreshNow,
    setIntervalSec,
    startTimer,
    stopTimer,
  }
})
