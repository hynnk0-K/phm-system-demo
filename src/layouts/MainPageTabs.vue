<template>
  <nav class="main-page-tabs" aria-label="열린 페이지">
    <div ref="tabListRef" class="main-page-tabs__list" @scroll="updateScrollState">
      <div
        v-for="item in pageTabs"
        :key="item.path"
        class="main-page-tabs__item"
        :class="{ 'main-page-tabs__item--active': item.path === route.fullPath }"
        :data-page-tab="getTabId(item.path)"
      >
        <button
          type="button"
          class="main-page-tabs__link"
          :class="{ 'main-page-tabs__link--active': item.path === route.fullPath }"
          :aria-current="item.path === route.fullPath ? 'page' : undefined"
          @click="selectPageTab(item.path)"
        >
          <Typography
            as="span"
            :variant="item.path === route.fullPath ? 'body-md-b' : 'body-md-r'"
            :color="item.path === route.fullPath ? 'var(--color-primary-500)' : undefined"
            line-height="18px"
            ellipsis
          >
            {{ getPageTabLabel(item) }}
          </Typography>
        </button>
        <AppButton
          v-if="item.path === route.fullPath"
          variant="ghost"
          circle
          :width="16"
          :aria-label="`${getPageTabLabel(item)} 탭 닫기`"
          class="main-page-tabs__close"
          @click.stop="closePageTab(item.path)"
        >
          <Icon name="cancel" :size="16" color="var(--color-primary-500)" />
        </AppButton>
      </div>
    </div>

    <div class="main-page-tabs__controls" aria-hidden="true">
      <AppButton
        variant="line"
        size="xs"
        native-type="button"
        :width="32"
        :disabled="!canScrollLeft"
        class="main-page-tabs__control-button"
        tabindex="-1"
        @click="scrollTabs('left')"
      >
        <Icon
          name="chevron_left"
          :size="16"
          :color="canScrollLeft ? 'var(--color-neutral-gray-800)' : 'var(--color-neutral-gray-400)'"
        />
      </AppButton>
      <AppButton
        variant="line"
        size="xs"
        native-type="button"
        :width="32"
        :disabled="!canScrollRight"
        class="main-page-tabs__control-button"
        tabindex="-1"
        @click="scrollTabs('right')"
      >
        <Icon
          name="chevron_right"
          :size="16"
          :color="
            canScrollRight ? 'var(--color-neutral-gray-800)' : 'var(--color-neutral-gray-400)'
          "
        />
      </AppButton>
      <AppDropdown
        trigger="click"
        placement="bottom-end"
        :items="tabActionItems"
        @command="handleTabAction"
      >
        <AppButton
          variant="line"
          size="xs"
          native-type="button"
          :width="32"
          tabindex="-1"
          class="main-page-tabs__control-button"
          aria-label="탭 옵션 더보기"
        >
          <Icon name="more_horiz" :size="16" color="var(--color-neutral-gray-800)" />
        </AppButton>
      </AppDropdown>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { AppButton, AppDropdown, Icon, Typography } from '@/components/app'
import { usePageTabs } from '@/composables/usePageTabs'
import { useRouteNavigationLabels } from '@/composables/useRouteNavigationLabels'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const {
  getPageTabLabel,
  getRouteTabItem,
  loadRouteNavigationData,
  syncMenuTabLabels: syncRouteMenuTabLabels,
} = useRouteNavigationLabels()
const { pageTabs } = usePageTabs()
const tabListRef = ref<HTMLElement>()
const canScrollLeft = ref(false)
const canScrollRight = ref(false)

function syncCurrentPageTab(): void {
  const tabItem = getRouteTabItem()
  if (!tabItem?.label) {
    return
  }

  // 같은 페이지는 쿼리가 달라도 탭 하나로 합친다(쿼리 제외 경로 기준).
  // 이미 열려 있으면 현재 경로(쿼리 포함)로 갱신만 하고 중복 탭은 만들지 않는다.
  const existing = pageTabs.value.find((item) => routePathOf(item.path) === route.path)
  if (existing) {
    existing.path = route.fullPath
    return
  }

  pageTabs.value.push(tabItem)
}

// 탭 경로에서 쿼리/해시를 제거한 순수 경로
function routePathOf(path: string): string {
  return path.split(/[?#]/)[0] ?? path
}

function syncMenuTabLabels(): void {
  pageTabs.value = syncRouteMenuTabLabels(pageTabs.value)
}

async function syncRouteNavigationData(): Promise<void> {
  await loadRouteNavigationData()
  syncCurrentPageTab()
  syncMenuTabLabels()
}

async function selectPageTab(path: string): Promise<void> {
  if (path === route.fullPath) {
    return
  }

  await router.push(path)
}

async function closePageTab(path: string): Promise<void> {
  if (pageTabs.value.length <= 1) {
    return
  }

  const tabIndex = pageTabs.value.findIndex((item) => item.path === path)

  if (tabIndex < 0) {
    return
  }

  const shouldMoveRoute = path === route.fullPath

  pageTabs.value.splice(tabIndex, 1)

  if (!shouldMoveRoute) {
    return
  }

  const nextTab = pageTabs.value[Math.min(tabIndex, pageTabs.value.length - 1)]

  if (nextTab) {
    await router.push(nextTab.path)
  }
}

const tabActionItems = computed(() => [
  { label: t('TAB.CLOSE_ALL'), command: 'close-all' },
  { label: t('TAB.CLOSE_OTHERS'), command: 'close-others' },
])

function handleTabAction(command: string | number): void {
  if (command === 'close-all') {
    closeAllTabs()
  } else if (command === 'close-others') {
    closeOtherTabs()
  }
}

// 현재 창만 남기고 모두 닫기
function closeOtherTabs(): void {
  pageTabs.value = pageTabs.value.filter((item) => item.path === route.fullPath)
}

// 전체 탭을 닫고 홈(종합현황)으로 이동
async function closeAllTabs(): Promise<void> {
  pageTabs.value = []

  if (route.name === 'home') {
    syncCurrentPageTab()
    return
  }

  await router.push({ name: 'home' })
}

function getTabId(path: string): string {
  return encodeURIComponent(path)
}

function updateScrollState(): void {
  const tabList = tabListRef.value

  if (!tabList) {
    canScrollLeft.value = false
    canScrollRight.value = false
    return
  }

  const scrollEnd = tabList.scrollWidth - tabList.clientWidth

  canScrollLeft.value = tabList.scrollLeft > 0
  canScrollRight.value = tabList.scrollLeft < scrollEnd - 1
}

function scrollTabs(direction: 'left' | 'right'): void {
  const tabList = tabListRef.value

  if (!tabList) {
    return
  }

  tabList.scrollBy({
    left: direction === 'left' ? -260 : 260,
    behavior: 'smooth',
  })
}

async function scrollActiveTabIntoView(): Promise<void> {
  await nextTick()

  const tabList = tabListRef.value
  const activeTab = tabList?.querySelector(`[data-page-tab="${getTabId(route.fullPath)}"]`)

  activeTab?.scrollIntoView({
    block: 'nearest',
    inline: 'nearest',
  })
  updateScrollState()
}

// 캐시가 렌더링되기 전에 열린 탭 목록에 현재 경로를 등록한다.
watch(() => route.fullPath, syncCurrentPageTab, { immediate: true, flush: 'sync' })
watch(() => route.fullPath, syncRouteNavigationData)
watch(() => [route.fullPath, pageTabs.value.length], scrollActiveTabIntoView)

onMounted(async () => {
  await Promise.all([syncRouteNavigationData(), scrollActiveTabIntoView()])
})
</script>

<style scoped lang="scss">
.main-page-tabs {
  position: relative;
  flex: 0 0 auto;
  min-width: 0;
  height: 48px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  overflow: hidden;
  border-radius: 16px;
  background-color: var(--color-neutral-white);
  box-shadow: 0 0 20px rgb(35 55 106 / 5%);

  &__list {
    flex: 1 1 auto;
    min-width: 0;
    height: 32px;
    display: flex;
    align-items: center;
    gap: 8px;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  &__item {
    position: relative;
    flex: 0 0 auto;
    min-width: 0;
    max-width: 240px;
    height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 12px;
    border-radius: 8px;
    background-color: var(--color-neutral-white);

    &--active {
      background-color: var(--color-primary-100);
    }

    &:hover {
      background-color: var(--color-primary-100);
    }
  }

  &__link {
    position: relative;
    z-index: 1;
    flex: 1 1 auto;
    min-width: 0;
    align-self: stretch;
    display: inline-flex;
    align-items: center;
    justify-content: flex-start;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
  }

  &__close {
    position: relative;
    z-index: 2;
    flex: 0 0 auto;

    :deep(.el-button__text) {
      line-height: 1;
    }
  }

  &__controls {
    position: relative;
    z-index: 3;
    flex: 0 0 auto;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    background-color: var(--color-neutral-white);
  }

  &__control-button {
    border-color: var(--color-neutral-gray-300);
    border-radius: 8px;

    &:not(.is-disabled):hover,
    &:not(.is-disabled):active {
      border-color: var(--color-neutral-gray-300);
      background-color: var(--color-neutral-white);
    }
  }
}
</style>
