<template>
  <DashboardBoardFrame
    class="group-status-board-section"
    :expanded="expanded"
    :header-right-separated="false"
    @update:expanded="emit('update:expanded', $event)"
  >
    <template #header-right>
      <div class="group-status-board-section__view-switch">
        <AppButton
          class="group-status-board-section__view-button"
          variant="text"
          size="xs"
          icon
          :width="24"
          aria-label="리스트 보기"
          :aria-pressed="activeViewMode === 'list'"
          @click="activeViewMode = 'list'"
        >
          <Icon name="list_alt" :size="24" :color="getViewIconColor('list')" />
        </AppButton>
        <AppButton
          class="group-status-board-section__view-button"
          variant="text"
          size="xs"
          icon
          :width="24"
          aria-label="그래프 보기"
          :aria-pressed="activeViewMode === 'graph'"
          @click="activeViewMode = 'graph'"
        >
          <Icon name="insert_chart" :size="24" :color="getViewIconColor('graph')" />
        </AppButton>
      </div>
      <AppButton
        class="group-status-board-section__pause-button"
        variant="text"
        size="xs"
        icon
        :width="24"
        :aria-label="isViewModeAutoSwitching ? '뷰어 자동 전환 정지' : '뷰어 자동 전환 재생'"
        :aria-pressed="isViewModeAutoSwitching"
        @click="toggleViewModeAutoSwitching"
      >
        <Icon
          :name="isViewModeAutoSwitching ? 'pause_circle' : 'play_circle'"
          :size="24"
          color="var(--color-primary-500)"
        />
      </AppButton>
    </template>

    <div class="group-status-board-section__body">
      <GroupStatusPanel
        v-for="(item, index) in groupNodeItems"
        :key="item.nodeId ?? item.nodeCode ?? index"
        :data="item"
        :title="getPanelTitle(item)"
        :view-mode="activeViewMode"
        :route-to="getDashboardMainlineRoute(item)"
        @select-status="openDiagList"
      />
    </div>

    <EquipmentDiagListModal
      v-model="isDiagListOpen"
      :node-id="selectedNodeId"
      :status="selectedStatus"
      :diag-type-code="selectedDiagTypeCode"
    />
  </DashboardBoardFrame>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RouteLocationRaw } from 'vue-router'

import type { DashboardOverviewResponse } from '@/apis/dashboard/dashboardApi'
import { AppButton, Icon } from '@/components/app'
import type { HealthStatus } from '@/constants/healthStatus'
import DashboardBoardFrame from '@/features/dashboard/components/DashboardBoardFrame.vue'
import EquipmentDiagListModal from '@/features/dashboard/components/overview/EquipmentDiagListModal.vue'
import GroupStatusPanel, {
  type GroupStatusViewMode,
} from '@/features/dashboard/home/components/status-board/GroupStatusPanel.vue'
import { useMenuStore } from '@/stores/menu'

withDefaults(
  defineProps<{
    expanded?: boolean
    groupNodeItems?: DashboardOverviewResponse[]
  }>(),
  {
    expanded: false,
    groupNodeItems: () => [],
  },
)

const emit = defineEmits<{
  (event: 'update:expanded', value: boolean): void
}>()

const { t } = useI18n()
const menuStore = useMenuStore()
const activeViewMode = ref<GroupStatusViewMode>('graph')
const isViewModeAutoSwitching = ref(true)

// 상단 상태와 진단타입별 막대 모두 해당 라인의 설비 진단 목록을 연다.
const isDiagListOpen = ref(false)
const selectedNodeId = ref<number>()
const selectedStatus = ref<HealthStatus>('normal')
const selectedDiagTypeCode = ref<string>()

function openDiagList(payload: {
  nodeId?: number
  status: HealthStatus
  diagTypeCode?: string
}): void {
  selectedNodeId.value = payload.nodeId
  selectedStatus.value = payload.status
  selectedDiagTypeCode.value = payload.diagTypeCode
  isDiagListOpen.value = true
}

let viewModeSwitchTimerId: ReturnType<typeof setInterval> | undefined

function getPanelTitle(item: DashboardOverviewResponse): string {
  if (item.menuCode) {
    const menuItem = menuStore.getMenuChainByCode(item.menuCode).at(-1)
    if (menuItem) return t(menuItem.i18nCode)
  }
  return item.nodeName ?? item.nodeCode ?? ''
}

// 종합현황 카드는 그룹 노드(메인라인)이므로 메인라인 대시보드로 이동한다. 라우트는 code 로 받는다.
function getDashboardMainlineRoute(item: DashboardOverviewResponse): RouteLocationRaw | undefined {
  if (!item.nodeCode) return undefined

  return {
    name: 'mainline',
    params: { nodeCode: item.nodeCode },
  }
}

function getViewIconColor(viewMode: GroupStatusViewMode): string {
  return activeViewMode.value === viewMode
    ? 'var(--color-primary-500)'
    : 'var(--color-neutral-gray-300)'
}

function switchViewMode(): void {
  activeViewMode.value = activeViewMode.value === 'graph' ? 'list' : 'graph'
}

function startViewModeAutoSwitching(): void {
  if (viewModeSwitchTimerId) return

  isViewModeAutoSwitching.value = true
  viewModeSwitchTimerId = setInterval(switchViewMode, 10000)
}

function stopViewModeAutoSwitching(): void {
  isViewModeAutoSwitching.value = false

  if (!viewModeSwitchTimerId) return

  clearInterval(viewModeSwitchTimerId)
  viewModeSwitchTimerId = undefined
}

function toggleViewModeAutoSwitching(): void {
  if (isViewModeAutoSwitching.value) {
    stopViewModeAutoSwitching()
    return
  }

  startViewModeAutoSwitching()
}

onMounted(async () => {
  await menuStore.loadMenuTree()
  startViewModeAutoSwitching()
})

onUnmounted(() => {
  stopViewModeAutoSwitching()
})
</script>

<style scoped lang="scss">
.group-status-board-section {
  &__view-switch {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  &__pause-button,
  &__view-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    align-self: center;
    width: 24px;
    height: 24px;
    padding: 0;
    color: inherit;
    background: transparent;
    border: 0;
  }

  &__body {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: max-content;
    align-items: start;
    align-content: start;
    gap: 16px;
    flex: 1 1 auto;
    min-height: 0;
    padding: 12px 16px 16px;
    background-color: var(--color-neutral-gray-100);
    overflow: auto;
  }
}
</style>
