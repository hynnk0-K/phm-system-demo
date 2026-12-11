<template>
  <div class="app-header__tools">
    <div class="app-header__refresh-control">
      <AppButton
        variant="ghost"
        size="xs"
        icon
        :width="40"
        :disabled="refreshStore.isRefreshing || isManualRefreshing"
        :aria-busy="isManualRefreshing"
        :aria-label="t('HEADER.REFRESH')"
        @click="handleRefreshClick"
      >
        <Icon
          class="app-header__refresh-icon"
          :class="{ 'app-header__refresh-icon--refreshing': isManualRefreshing }"
          name="cached"
          :size="24"
          :color="
            isManualRefreshing ? 'var(--color-neutral-gray-500)' : 'var(--color-neutral-gray-800)'
          "
        />
      </AppButton>

      <Typography
        v-if="refreshStore.intervalSec > 0"
        class="app-header__refresh-countdown-label"
        variant="body-xs-m"
        color="var(--color-neutral-gray-700)"
        nowrap
      >
        {{ refreshStore.remainingSec }}s
      </Typography>

      <AppDivider
        class="app-header__refresh-divider"
        direction="vertical"
        height="24"
        color="var(--color-neutral-gray-400)"
      />

      <div class="app-header__refresh-schedule">
        <AppSelect
          v-model="refreshInterval"
          class="app-header__refresh-select"
          size="sm"
          :width="74"
          :options="refreshIntervalOptions"
          :clearable="false"
          aria-label="새로고침 주기"
        />
      </div>

      <div class="app-header__refresh-updated">
        <Typography variant="body-xs-m" color="var(--color-neutral-gray-700)" nowrap>
          마지막 업데이트 일시
        </Typography>
        <Typography variant="label-md-m" color="var(--color-neutral-gray-700)" nowrap>
          {{ lastUpdatedLabel }}
        </Typography>
      </div>
    </div>

    <AppButton
      variant="ghost"
      size="xs"
      icon
      :width="40"
      :aria-label="isFullscreen ? '전체화면 종료' : '전체화면'"
      @click="toggleFullscreen"
    >
      <Icon
        :name="isFullscreen ? 'zoom_in_map' : 'zoom_out_map'"
        :size="24"
        color="var(--color-neutral-gray-800)"
      />
    </AppButton>

    <div class="app-header__notification">
      <AppButton
        variant="ghost"
        size="xs"
        icon
        :width="40"
        aria-label="알람 리스트 열기"
        @click="goToAlarmList"
      >
        <Icon name="notifications" :size="24" color="var(--color-neutral-gray-800)" />
      </AppButton>
      <span
        v-if="unreadNotificationCount > 0"
        class="app-header__notification-badge"
        aria-hidden="true"
      >
        {{ notificationBadgeLabel }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { getUnconfirmedAlarmCount } from '@/apis/alarms/alarmsApi'
import { AppButton, AppDivider, AppSelect, Icon, Typography } from '@/components/app'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { useRefreshStore } from '@/stores/refresh'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds } from '@/utils/date'
import { toast } from '@/utils/toast'

const { t } = useI18n()
const router = useRouter()
const refreshStore = useRefreshStore()
const isManualRefreshing = ref(false)
const MANUAL_REFRESH_MIN_DURATION_MS = 500
let manualRefreshStartedAt: number | undefined
let manualRefreshTimer: ReturnType<typeof setTimeout> | undefined
const lastUpdatedLabel = computed(() =>
  refreshStore.lastUpdatedAt === undefined
    ? '-'
    : formatDateTimeWithSeconds(new Date(refreshStore.lastUpdatedAt).toISOString()),
)
const isFullscreen = ref(false)
const refreshInterval = computed({
  get: () => String(refreshStore.intervalSec),
  set: (value) => refreshStore.setIntervalSec(Number(value)),
})
const unreadNotificationCount = ref(0)
const notificationBadgeLabel = computed(() =>
  unreadNotificationCount.value > 99 ? '99+' : `${unreadNotificationCount.value}`,
)

async function fetchUnreadNotificationCount(): Promise<void> {
  const count = await callApi(() => getUnconfirmedAlarmCount(), { errorToast: false })

  if (count !== undefined) {
    unreadNotificationCount.value = count
    refreshStore.markUpdated()
  }
}

function handleRefreshClick(): void {
  if (refreshStore.isRefreshing || isManualRefreshing.value) return

  isManualRefreshing.value = true
  manualRefreshStartedAt = Date.now()
  refreshStore.refreshNow()
  toast.success(t('HEADER.REFRESH_SUCCESS'), { title: t('HEADER.REFRESH') })
}

function finishManualRefresh(): void {
  if (manualRefreshStartedAt === undefined) return

  if (manualRefreshTimer !== undefined) {
    clearTimeout(manualRefreshTimer)
  }

  const remainingDuration = Math.max(
    0,
    MANUAL_REFRESH_MIN_DURATION_MS - (Date.now() - manualRefreshStartedAt),
  )

  manualRefreshTimer = setTimeout(() => {
    isManualRefreshing.value = false
    manualRefreshStartedAt = undefined
    manualRefreshTimer = undefined
  }, remainingDuration)
}

watch(
  () => refreshStore.isRefreshing,
  (isRefreshing) => {
    if (!isRefreshing && isManualRefreshing.value) {
      finishManualRefresh()
    }
  },
)

const refreshIntervalOptions = computed(() => [
  { label: '사용안함', value: '0' },
  ...[10, 30, 60].map((seconds) => ({
    label: t('HEADER.REFRESH_INTERVAL_SEC', { seconds }),
    value: String(seconds),
  })),
])

function handleFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen()
    } else {
      await document.exitFullscreen()
    }
  } catch (error) {
    // 브라우저가 전체화면 요청을 거부(권한/제스처 등)해도 UX상 치명적이지 않으므로 로깅만 한다.
    console.error(error)
  }
}

function goToAlarmList(): void {
  // 헤더에서 진입 시 미확인 알람만 보이도록 확인여부=미확인(false)으로 시드
  router.push({ name: 'equipment-alarm-history', query: { confirmStatus: 'false' } })
}

useAutoRefresh(fetchUnreadNotificationCount)

onMounted(() => {
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  refreshStore.startTimer()
  fetchUnreadNotificationCount()
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  refreshStore.stopTimer()

  if (manualRefreshTimer !== undefined) {
    clearTimeout(manualRefreshTimer)
  }
})
</script>

<style scoped lang="scss">
.app-header__tools {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.app-header {
  &__refresh-control {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  &__refresh-divider {
    margin: 0 4px;
  }

  &__refresh-countdown-label {
    width: 20px;
    font-size: 10px;
    text-align: center;
  }

  &__refresh-icon--refreshing {
    animation: header-refresh-spin 0.8s linear infinite;
  }

  &__refresh-schedule,
  &__refresh-updated {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    flex-shrink: 0;
  }

  &__refresh-schedule {
    align-items: center;
  }

  &__refresh-updated {
    padding-left: 8px;
  }
}

@keyframes header-refresh-spin {
  to {
    transform: rotate(360deg);
  }
}

.app-header__notification {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
}

.app-header__notification-badge {
  position: absolute;
  top: 4px;
  right: 1px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 15px;
  height: 15px;
  padding: 0 3px;
  color: var(--color-neutral-white);
  background-color: var(--color-primary-500);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  pointer-events: none;
}
</style>
