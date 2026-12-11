<template>
  <div class="app-shell">
    <MainHeader />

    <div class="app-shell__content" :style="appShellContentStyle">
      <div class="app-shell__snb-group" :style="snbGroupStyle">
        <div
          class="app-shell__main-snb-slot"
          :class="{ 'app-shell__main-snb-slot--hidden': sidebarMode === 'hidden' }"
        >
          <MainSidebar :mode="sidebarMode" @set-mode="setSidebarMode" />
        </div>
      </div>

      <div class="app-shell__main">
        <div class="app-shell__tabs">
          <MainPageTabs />
        </div>

        <PageHeader
          v-model:expanded="isPageHeaderContentVisible"
          :has-content="hasPageHeaderContent"
          :show-favorite="canToggleFavorite"
          :favorite="isCurrentFavorite"
          @toggle-favorite="handleToggleFavorite"
        >
          <PageHeaderContentSlot v-if="pageHeaderContentSlot" />
        </PageHeader>

        <!-- 관리자·메뉴얼 등: 메인 영역 높이 고정 후 내부 스크롤 -->
        <MainContainer
          :fit="shouldMainContainerFit"
          :min-height="mainContainerMinHeight"
          :min-width="mainContainerMinWidth"
        >
          <RouterView v-slot="{ Component, route: pageRoute }">
            <KeepAlive :include="openTabNames" :max="20">
              <component
                :is="getOrCreateWrapper(pageRoute.path, Component, pageRoute)"
                v-if="Component"
                :key="pageRoute.path"
              />
            </KeepAlive>
          </RouterView>
        </MainContainer>
      </div>
    </div>

    <!-- PMI 알람 목록 도크는 2026-12-09 회의 결정으로 전체 화면에서 끈다. 다시 쓰려면 PMI_ALARM_DOCK_ENABLED만 true로. -->
    <PmiAlarmDock v-if="PMI_ALARM_DOCK_ENABLED" />
  </div>
</template>

<script setup lang="ts">
import {
  cloneVNode,
  type Component as VueComponent,
  computed,
  defineComponent,
  onBeforeUnmount,
  provide,
  ref,
  shallowReactive,
  shallowRef,
  type Slot,
  type VNode,
  watch,
} from 'vue'
import {
  routeLocationKey,
  type RouteLocationNormalizedLoaded,
  routerViewLocationKey,
  useRoute,
} from 'vue-router'

import { PageHeader, pageHeaderContentKey } from '@/components/common/layout'
import { pageTabCacheName, pageTabPath, usePageTabs } from '@/composables/usePageTabs'
import { useUserFavorite } from '@/composables/useUserFavorite'
import PmiAlarmDock from '@/features/pmi/PmiAlarmDock.vue'

import MainContainer from './MainContainer.vue'
import MainHeader from './MainHeader.vue'
import MainPageTabs from './MainPageTabs.vue'
import MainSidebar from './MainSidebar.vue'
type SidebarMode = 'expanded' | 'collapsed' | 'hidden'

const EXPANDED_SNB_WIDTH = 210
const COLLAPSED_SNB_WIDTH = 80
// 사이드 PMI 알람 목록 도크 사용 여부 (2026-12-09 회의: 전체 화면 비활성화)
const PMI_ALARM_DOCK_ENABLED = false

const route = useRoute()
const { pageTabs } = usePageTabs()
const wrappers = new Map<string, VueComponent>()
const openTabNames = computed(() => [
  ...new Set([
    ...pageTabs.value.map((tab) => pageTabCacheName(tab.path)),
    pageTabCacheName(route.path),
  ]),
])

// 같은 컴포넌트도 경로별로 별도 인스턴스를 보관한다. 쿼리 변경은 같은 탭에 적용한다.
function getOrCreateWrapper(
  path: string,
  page: VNode,
  pageRoute: RouteLocationNormalizedLoaded,
): VueComponent {
  const existing = wrappers.get(path)
  if (existing) return existing

  const wrapper = defineComponent({
    name: pageTabCacheName(path),
    setup() {
      // 숨겨진 탭의 useRoute가 다른 탭의 params/query를 따라가지 않도록 분리한다.
      const tabRoute = shallowReactive({ ...pageRoute })
      provide(routeLocationKey, tabRoute)
      // 설비/관리자 영역의 중첩 RouterView도 현재 탭의 라우트만 렌더링한다.
      provide(
        routerViewLocationKey,
        computed(() => tabRoute),
      )
      watch(
        () => route.fullPath,
        () => {
          if (route.path === path) Object.assign(tabRoute, route)
        },
        { flush: 'sync' },
      )
      return () => cloneVNode(page)
    },
  })
  wrappers.set(path, wrapper)
  return wrapper
}

watch(
  () => pageTabs.value.map((tab) => pageTabPath(tab.path)),
  (paths) => {
    for (const path of wrappers.keys()) {
      if (path !== route.path && !paths.includes(path)) wrappers.delete(path)
    }
  },
)

onBeforeUnmount(() => {
  pageTabs.value = []
  wrappers.clear()
})
const isPageHeaderContentVisible = ref(true)
const sidebarMode = ref<SidebarMode>('expanded')
const pageHeaderContentSlot = shallowRef<Slot>()
const {
  canToggle: canToggleFavorite,
  isFavorite: isCurrentFavorite,
  toggle: handleToggleFavorite,
} = useUserFavorite()

/** 라우트 meta.mainContainerFit 로 선언 (관리자·메뉴얼 등) */
const shouldMainContainerFit = computed(() =>
  route.matched.some((matchedRoute) => Boolean(matchedRoute.meta.mainContainerFit)),
)
/** 매칭된 라우트들 중 가장 안쪽(자식 우선)에서 숫자형 meta 값을 찾음 */
function resolveMatchedMetaNumber(
  key: 'mainContainerMinHeight' | 'mainContainerMinWidth',
): number | undefined {
  for (let index = route.matched.length - 1; index >= 0; index -= 1) {
    const value = route.matched[index]?.meta[key]

    if (typeof value === 'number') {
      return value
    }
  }

  return undefined
}

/** 콘텐츠 최소 높이(px) override. 미지정 시 MainContainer 기본값. 영역이 더 짧으면 바깥/내부 스크롤 */
const mainContainerMinHeight = computed<number | undefined>(() =>
  resolveMatchedMetaNumber('mainContainerMinHeight'),
)
/** 콘텐츠 최소 너비(px) override. 미지정 시 MainContainer 기본값. 영역이 더 좁으면 가로 스크롤 */
const mainContainerMinWidth = computed<number | undefined>(() =>
  resolveMatchedMetaNumber('mainContainerMinWidth'),
)
const hasPageHeaderContent = computed(() => Boolean(pageHeaderContentSlot.value))
const PageHeaderContentSlot = () => pageHeaderContentSlot.value?.()

provide(pageHeaderContentKey, {
  setPageHeaderContent(slot) {
    pageHeaderContentSlot.value = slot
  },
  clearPageHeaderContent(slot) {
    if (pageHeaderContentSlot.value === slot) {
      pageHeaderContentSlot.value = undefined
    }
  },
})

const snbGroupWidthPx = computed(() => {
  if (sidebarMode.value === 'expanded') return EXPANDED_SNB_WIDTH
  if (sidebarMode.value === 'collapsed') return COLLAPSED_SNB_WIDTH
  return 0
})

const snbGroupStyle = computed(() => ({
  width: `${snbGroupWidthPx.value}px`,
  flexBasis: `${snbGroupWidthPx.value}px`,
}))

const appShellContentStyle = computed(() => ({
  columnGap: sidebarMode.value === 'hidden' ? '0' : '16px',
  // 접힘: 좌 32 / 우 16 (접힌 토글 버튼이 뜨는 좌측 여백 확보)
  paddingLeft: sidebarMode.value === 'hidden' ? '32px' : '16px',
}))

function setSidebarMode(mode: SidebarMode) {
  sidebarMode.value = mode
}

watch(
  () => route.fullPath,
  () => {
    isPageHeaderContentVisible.value = true
  },
)
</script>

<style scoped lang="scss">
.app-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-width: 0;
  background-color: var(--color-secondary-navy-200);
  overflow: hidden;

  &__content {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    align-items: stretch;
    padding: 0 16px 16px;
    background-color: var(--color-secondary-navy-200);
    overflow: visible;
  }

  &__main {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
    overflow: visible;
  }

  &__tabs {
    flex: 0 0 auto;
    min-width: 0;
    overflow: visible;
  }

  &__snb-group {
    flex: 0 0 auto;
    min-width: 0;
    height: 100%;
    display: flex;
    align-items: stretch;
    overflow: hidden;
    transition:
      width 240ms ease,
      flex-basis 240ms ease;
  }

  &__main-snb-slot {
    flex: 0 0 100%;
    width: 100%;
    min-width: 0;
    overflow: hidden;
    transition:
      width 240ms ease,
      flex-basis 240ms ease,
      opacity 180ms ease;
  }

  &__main-snb-slot--hidden {
    opacity: 1;
  }
}
</style>
