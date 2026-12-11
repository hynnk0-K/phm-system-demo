<template>
  <aside
    class="main-snb"
    :class="{
      'main-snb--collapsed': mode === 'hidden',
      'main-snb--compact': mode === 'collapsed',
    }"
    aria-label="사이드 내비게이션"
  >
    <div v-if="mode !== 'hidden'" class="main-snb__top">
      <div v-if="mode === 'expanded'" class="main-snb__switch">
        <div class="main-snb__tabs" role="tablist" aria-label="사이드 메뉴 보기">
          <button
            v-for="tab in menuTabs"
            :key="tab.value"
            class="main-snb__tab"
            :class="{ 'main-snb__tab--active': activeMenuTab === tab.value }"
            type="button"
            role="tab"
            :aria-selected="activeMenuTab === tab.value"
            @click="activeMenuTab = tab.value"
          >
            <Typography as="span" variant="label-sm-r" :color="getTabColor(tab.value)">
              {{ tab.label }}
            </Typography>
          </button>
        </div>

        <div class="main-snb__arrows">
          <button
            type="button"
            class="main-snb__arrow-button"
            aria-label="전체 메뉴 접기"
            @click="collapseAllMenus"
          >
            <Icon name="keyboard_arrow_up" size="sm" color="var(--color-neutral-gray-700)" />
          </button>
          <button
            type="button"
            class="main-snb__arrow-button"
            aria-label="전체 메뉴 펼치기"
            @click="expandAllMenus"
          >
            <Icon name="keyboard_arrow_down" size="sm" color="var(--color-neutral-gray-700)" />
          </button>
        </div>
      </div>

      <nav
        v-if="mode === 'expanded' && activeMenuTab === 'favorites'"
        class="main-snb__nav"
        aria-label="즐겨찾기 메뉴"
      >
        <div
          v-for="item in favoriteSidebarMenuItems"
          :key="item.code"
          class="main-snb__favorite-item"
        >
          <component
            :is="item.path ? RouterLink : 'button'"
            class="main-snb__favorite-link"
            :class="{ 'main-snb__favorite-link--active': isActive(item) }"
            v-bind="item.path ? { to: item.path } : { type: 'button' }"
          >
            <Typography
              as="span"
              :variant="isActive(item) ? 'body-md-b' : 'body-md-r'"
              color="currentColor"
              class="main-snb__favorite-label"
              line-height="1.25"
              ellipsis
            >
              {{ item.label }}
            </Typography>
          </component>
          <button
            type="button"
            class="main-snb__favorite-remove"
            :aria-label="`${item.label} 즐겨찾기 해제`"
            @click="removeFavoriteItem(item)"
          >
            <Icon name="close" size="sm" color="var(--color-neutral-black)" />
          </button>
        </div>
      </nav>

      <nav v-else class="main-snb__nav" aria-label="주요 메뉴">
        <div v-for="item in sidebarMenuItems" :key="item.code" class="main-snb__menu-group">
          <AppDropdown
            v-if="mode === 'collapsed' && hasChildren(item)"
            trigger="hover"
            placement="right-start"
            :width="160"
          >
            <component
              :is="firstPagePath(item) ? RouterLink : 'button'"
              class="main-snb__menu-item"
              :class="{ 'main-snb__menu-item--active': isActive(item) }"
              v-bind="firstPagePath(item) ? { to: firstPagePath(item) } : { type: 'button' }"
              :aria-label="item.label"
              @click="handleCollapsedItemClick(item)"
            >
              <Icon name="apps" size="md" color="currentColor" />
              <Typography
                as="span"
                variant="body-sm-m"
                color="currentColor"
                class="main-snb__menu-label"
                line-height="1.25"
                ellipsis
              >
                {{ item.label }}
              </Typography>
            </component>

            <template #dropdown>
              <div class="main-snb__flyout" role="menu" :aria-label="`${item.label} 하위 메뉴`">
                <component
                  :is="child.path ? RouterLink : 'button'"
                  v-for="child in flattenSidebarMenuItems(item.children)"
                  :key="child.code"
                  class="main-snb__flyout-item"
                  :class="{ 'main-snb__flyout-item--active': isCurrentItem(child) }"
                  v-bind="child.path ? { to: child.path } : { type: 'button' }"
                  role="menuitem"
                  @click="handleItemClick(child)"
                >
                  <Typography
                    as="span"
                    variant="body-md-r"
                    color="currentColor"
                    line-height="1.25"
                    ellipsis
                  >
                    {{ child.label }}
                  </Typography>
                </component>
              </div>
            </template>
          </AppDropdown>

          <component
            :is="item.path ? RouterLink : 'button'"
            v-else
            class="main-snb__menu-item"
            :class="{
              'main-snb__menu-item--active': isCurrentItem(item),
              'main-snb__menu-item--expanded': isExpanded(item),
            }"
            v-bind="item.path ? { to: item.path } : { type: 'button' }"
            @click="handleItemClick(item)"
          >
            <Icon name="apps" :size="mode === 'expanded' ? 'sm' : 'md'" color="currentColor" />
            <Typography
              as="span"
              :variant="isCurrentItem(item) ? 'body-md-b' : 'body-md-r'"
              color="currentColor"
              class="main-snb__menu-label"
              line-height="1.25"
              ellipsis
            >
              {{ item.label }}
            </Typography>
            <span
              v-if="hasChildren(item) && mode === 'expanded'"
              class="main-snb__toggle"
              role="button"
              :aria-label="isExpanded(item) ? '하위 메뉴 접기' : '하위 메뉴 펼치기'"
              @click.stop.prevent="toggleExpand(item)"
            >
              <Icon :name="isExpanded(item) ? 'remove' : 'add'" size="sm" color="currentColor" />
            </span>
          </component>

          <AppCollapseTransition
            v-if="hasChildren(item) && mode === 'expanded'"
            :visible="isExpanded(item)"
            class="main-snb__submenu"
          >
            <div class="main-snb__submenu-stack">
              <template v-for="child in item.children" :key="child.code">
                <component
                  :is="child.path ? RouterLink : 'button'"
                  class="main-snb__submenu-item"
                  :class="{
                    'main-snb__submenu-item--active': isCurrentItem(child),
                    'main-snb__submenu-item--expanded': isExpanded(child),
                  }"
                  v-bind="child.path ? { to: child.path } : { type: 'button' }"
                  @click="handleItemClick(child)"
                >
                  <Typography
                    as="span"
                    :variant="isCurrentItem(child) ? 'body-md-b' : 'body-md-r'"
                    color="currentColor"
                    class="main-snb__submenu-label"
                    line-height="1.25"
                    ellipsis
                  >
                    {{ child.label }}
                  </Typography>
                  <span
                    v-if="hasChildren(child)"
                    class="main-snb__toggle"
                    role="button"
                    :aria-label="isExpanded(child) ? '하위 메뉴 접기' : '하위 메뉴 펼치기'"
                    @click.stop.prevent="toggleExpand(child)"
                  >
                    <Icon
                      :name="isExpanded(child) ? 'remove' : 'add'"
                      size="sm"
                      color="currentColor"
                    />
                  </span>
                </component>

                <AppCollapseTransition
                  v-if="hasChildren(child) && mode === 'expanded'"
                  :visible="isExpanded(child)"
                  class="main-snb__third-menu"
                >
                  <div class="main-snb__third-menu-stack">
                    <template v-for="grandchild in child.children" :key="grandchild.code">
                      <component
                        :is="grandchild.path ? RouterLink : 'button'"
                        class="main-snb__third-menu-item"
                        :class="{ 'main-snb__third-menu-item--active': isCurrentItem(grandchild) }"
                        v-bind="grandchild.path ? { to: grandchild.path } : { type: 'button' }"
                        @click="handleItemClick(grandchild)"
                      >
                        <Typography
                          as="span"
                          :variant="isCurrentItem(grandchild) ? 'body-md-b' : 'label-md-m'"
                          color="currentColor"
                          class="main-snb__third-menu-label"
                          line-height="1.25"
                          ellipsis
                        >
                          {{ grandchild.label }}
                        </Typography>
                        <span
                          v-if="hasChildren(grandchild)"
                          class="main-snb__toggle"
                          role="button"
                          :aria-label="
                            isExpanded(grandchild) ? '하위 메뉴 접기' : '하위 메뉴 펼치기'
                          "
                          @click.stop.prevent="toggleExpand(grandchild)"
                        >
                          <Icon
                            :name="isExpanded(grandchild) ? 'remove' : 'add'"
                            size="sm"
                            color="currentColor"
                          />
                        </span>
                      </component>
                      <AppCollapseTransition
                        v-if="hasChildren(grandchild)"
                        :visible="isExpanded(grandchild)"
                      >
                        <component
                          :is="station.path ? RouterLink : 'button'"
                          v-for="station in grandchild.children"
                          :key="station.code"
                          class="main-snb__third-menu-item main-snb__station-menu-item"
                          :class="{ 'main-snb__third-menu-item--active': isCurrentItem(station) }"
                          v-bind="station.path ? { to: station.path } : { type: 'button' }"
                        >
                          <Typography
                            as="span"
                            variant="label-md-m"
                            color="currentColor"
                            line-height="1.25"
                            ellipsis
                          >
                            {{ station.label }}
                          </Typography>
                        </component>
                      </AppCollapseTransition>
                    </template>
                  </div>
                </AppCollapseTransition>
              </template>
            </div>
          </AppCollapseTransition>
        </div>
      </nav>
    </div>

    <div class="main-snb__close-area">
      <button
        v-if="mode === 'expanded'"
        class="main-snb__close-button"
        type="button"
        aria-label="사이드바 축소"
        @click="emit('set-mode', 'collapsed')"
      >
        <Icon name="chevron_left" size="sm" color="var(--color-neutral-gray-800)" />
      </button>
      <template v-if="mode === 'expanded'">
        <button
          class="main-snb__close-button"
          type="button"
          aria-label="사이드바 전체 닫기"
          @click="emit('set-mode', 'hidden')"
        >
          <Icon name="keyboard_double_arrow_left" size="sm" color="var(--color-neutral-gray-800)" />
        </button>
      </template>
      <template v-else-if="mode === 'collapsed'">
        <button
          class="main-snb__close-button"
          type="button"
          aria-label="사이드바 전체 닫기"
          @click="emit('set-mode', 'hidden')"
        >
          <Icon name="chevron_left" size="sm" color="var(--color-neutral-gray-800)" />
        </button>
        <button
          class="main-snb__close-button"
          type="button"
          aria-label="사이드바 펼치기"
          @click="emit('set-mode', 'expanded')"
        >
          <Icon name="chevron_right" size="sm" color="var(--color-neutral-gray-800)" />
        </button>
      </template>
      <button
        v-else
        class="main-snb__close-button"
        type="button"
        aria-label="사이드바 펼치기"
        @click="emit('set-mode', 'expanded')"
      >
        <Icon name="chevron_right" size="sm" color="var(--color-neutral-gray-800)" />
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute } from 'vue-router'

import type { MapNodeTreeItem } from '@/apis/mapNodes/mapNodeApi'
import type { MenuTreeItem } from '@/apis/menus/menuApi'
import { AppCollapseTransition, AppDropdown, Icon, Typography } from '@/components/app'
import { useAuthStore } from '@/stores/auth'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'
import { useMenuStore } from '@/stores/menu'
import { useUserFavoritesStore } from '@/stores/userFavorites'
import { callApi } from '@/utils/api/callApi'
import {
  getMenuNodeId,
  resolveMenuItemPath,
  SUBLINE_NODE_BASE_PATH,
  withPlcLabelPrefix,
} from '@/utils/menu'

type SidebarMode = 'expanded' | 'collapsed' | 'hidden'

const props = defineProps<{
  mode: SidebarMode
}>()

const emit = defineEmits<{
  (event: 'set-mode', mode: SidebarMode): void
}>()

type MenuTab = 'favorites' | 'all'
interface SidebarMenuItem {
  code: string
  label: string
  nodeId?: number
  path?: string
  children: SidebarMenuItem[]
}

const route = useRoute()
const { t } = useI18n()
const authStore = useAuthStore()
const menuStore = useMenuStore()
const mapNodeTreeStore = useMapNodeTreeStore()
const userFavoritesStore = useUserFavoritesStore()

const activeMenuTab = ref<MenuTab>('all')
const menuTabs = computed<{ label: string; value: MenuTab }[]>(() => [
  { label: t('SIDEBAR.FAVORITES'), value: 'favorites' },
  { label: t('SIDEBAR.ALL_MENU'), value: 'all' },
])

// /me 메뉴를 기본으로 하고 메인라인 하위 계층은 맵 노드 트리로 보완한다.
const menuItems = computed<MenuTreeItem[]>(() => menuStore.menuItems)

// 메인라인 id → 그 아래 서브라인(호기 children 포함).
// 조회 필터·PMI 도크와 같은 전역 트리(설비 등록 노드만, 호기까지)를 공유해 사이드바용 요청을 따로 하지 않는다.
// 설비 관리 저장 등으로 전역 트리가 다시 조회되면 메뉴도 자동으로 갱신된다.
const subLineNodesByParentId = computed(() => {
  const result = new Map<number, MapNodeTreeItem[]>()

  walkMapNodes(mapNodeTreeStore.getTree(false, true), (node) => {
    // 사용 중인 서브라인만 표시한다. (전역 트리는 사용 여부로 거르지 않고 받는다)
    if (node.nodeType !== 'SUBLINE' || node.isUse === false || node.parentId == null) return
    result.set(node.parentId, [...(result.get(node.parentId) ?? []), node])
  })
  result.forEach((subLines) => subLines.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)))

  return result
})
const sidebarMenuItems = computed<SidebarMenuItem[]>(() => menuItems.value.map(toSidebarMenuItem))
const favoriteSidebarMenuItems = computed<SidebarMenuItem[]>(() => {
  const favoriteMenuCodes = [...userFavoritesStore.favoriteMenuCodes].sort()
  const menuItemsByCode = new Map(
    flattenSidebarMenuItems(sidebarMenuItems.value).map((item) => [item.code, item]),
  )

  // 즐겨찾기는 그룹 맥락 없는 평면 목록이라, PLC 모니터링 메뉴는 대시보드 메뉴와 라벨이 겹친다.
  // 탭과 동일하게 "PLC-" 접두사를 붙여 구분한다.
  return favoriteMenuCodes.map((menuCode) => {
    const item = menuItemsByCode.get(menuCode) ?? toFavoriteFallbackItem(menuCode)
    return { ...item, label: withPlcLabelPrefix(item.label, item.path) }
  })
})

// 펼친 그룹은 메뉴 code로 추적한다.
const expandedCodes = ref<Set<string>>(new Set())

function hasChildren(item: SidebarMenuItem): boolean {
  return item.children.length > 0
}

// nodeId/url 기반 실제 라우트 경로. 없으면 이동 불가(데이터 미입력) 항목.
function itemTo(item: MenuTreeItem): string | undefined {
  return resolveMenuItemPath(item)
}

// 설비가 등록된 서브라인은 메인라인 대시보드 메뉴에서만 표시한다.
// PLC 백업 모니터링도 동일한 nodeId를 사용하지만, 서브라인 메뉴를 붙이지 않는다.
function isMainLineDashboardMenu(item: MenuTreeItem): boolean {
  return itemTo(item)?.startsWith('/mainline/') ?? false
}

// /me 메뉴 항목을 사이드바 항목으로 바꾼다. (하위 메뉴도 재귀로 변환)
// 메인라인 대시보드 메뉴(/mainline/...)면 맵 노드 트리에서 불러온 서브라인·호기(STATION) 메뉴를
// children 뒤에 붙여 실제로 사이드바에 표시한다. 그 외 메뉴는 /me 메뉴 구조 그대로다.
function toSidebarMenuItem(item: MenuTreeItem): SidebarMenuItem {
  const menuChildren = (item.children ?? []).map(toSidebarMenuItem)
  const nodeId = getMenuNodeId(item)
  const subLineChildren =
    nodeId == null || !isMainLineDashboardMenu(item)
      ? []
      : (subLineNodesByParentId.value.get(nodeId) ?? []).map(toSubLineMenuItem)

  return {
    code: item.code,
    label: t(item.i18nCode),
    nodeId,
    path: itemTo(item),
    children: [...menuChildren, ...subLineChildren],
  }
}

function toSubLineMenuItem(item: MapNodeTreeItem): SidebarMenuItem {
  const path = item.code ? `${SUBLINE_NODE_BASE_PATH}/${encodeURIComponent(item.code)}` : undefined
  return {
    code: `map-node-${item.id}`,
    label: item.name,
    nodeId: item.id,
    // 라우트는 서브라인 code 로 받는다. code 없으면 이동 불가 항목으로 둔다.
    path,
    children: (item.children ?? [])
      .filter((node) => node.nodeType === 'STATION')
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((node) => ({
        code: `map-node-${node.id}`,
        label: node.name,
        nodeId: node.id,
        path: path && node.code ? `${path}/station/${encodeURIComponent(node.code)}` : undefined,
        children: [],
      })),
  }
}

// 현재 메뉴 트리에 없는 즐겨찾기(메뉴 삭제 등)는 코드만 표시해 해제할 수 있게 한다.
function toFavoriteFallbackItem(menuCode: string): SidebarMenuItem {
  return {
    code: menuCode,
    label: menuCode,
    path: undefined,
    children: [],
  }
}

function isPathActive(path: string | undefined): boolean {
  if (!path) {
    return false
  }

  const currentPath = normalizePath(route.path)
  const itemPath = normalizePath(path)

  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`)
}

function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith('/')) {
    return path.slice(0, -1)
  }

  return path
}

function isActive(item: SidebarMenuItem): boolean {
  return isPathActive(item.path) || item.children.some((child) => isActive(child))
}

// 항목 자신의 경로가 현재 라우트일 때 활성 표시 (이동 가능한 부모 메뉴도 자기 경로면 활성)
function isCurrentItem(item: SidebarMenuItem): boolean {
  return item.path !== undefined && normalizePath(route.path) === normalizePath(item.path)
}

function isExpanded(item: SidebarMenuItem): boolean {
  return expandedCodes.value.has(item.code)
}

function getTabColor(tab: MenuTab): string {
  return activeMenuTab.value === tab
    ? 'var(--color-neutral-black)'
    : 'var(--color-neutral-gray-600)'
}

// 전체 메뉴 접기/펼치기 (자식 있는 그룹 대상)
function collapseAllMenus(): void {
  expandedCodes.value = new Set()
}

function expandAllMenus(): void {
  expandedCodes.value = new Set(collectExpandableCodes(sidebarMenuItems.value))
}

function toggleExpand(item: SidebarMenuItem): void {
  const next = new Set(expandedCodes.value)
  if (next.has(item.code)) {
    next.delete(item.code)
  } else {
    next.add(item.code)
  }
  expandedCodes.value = next
}

function handleItemClick(item: SidebarMenuItem): void {
  // 경로가 없는 그룹(디렉터리)만 행 클릭으로 펼침/접힘을 토글한다.
  // 경로가 있으면 RouterLink가 이동을 처리하고, 펼침/접힘은 토글 아이콘이 담당한다.
  if (hasChildren(item) && !item.path) {
    if (props.mode === 'collapsed') {
      expandedCodes.value = new Set([...expandedCodes.value, item.code])
      emit('set-mode', 'expanded')
      return
    }

    toggleExpand(item)
  }
}
function firstPagePath(item: SidebarMenuItem): string | undefined {
  for (const child of item.children) {
    if (child.path) return child.path

    const nestedPath = firstPagePath(child)
    if (nestedPath) return nestedPath
  }

  return item.path
}

function handleCollapsedItemClick(item: SidebarMenuItem): void {
  if (!firstPagePath(item)) {
    handleItemClick(item)
  }
}

function collectExpandableCodes(items: SidebarMenuItem[]): string[] {
  return items.flatMap((item) => [
    ...(hasChildren(item) ? [item.code] : []),
    ...collectExpandableCodes(item.children),
  ])
}

function flattenSidebarMenuItems(items: SidebarMenuItem[]): SidebarMenuItem[] {
  return items.flatMap((item) => [item, ...flattenSidebarMenuItems(item.children)])
}

// 맵 노드 트리를 깊이 우선으로 훑는다.
function walkMapNodes(nodes: MapNodeTreeItem[], visit: (node: MapNodeTreeItem) => void): void {
  for (const node of nodes) {
    visit(node)
    walkMapNodes(node.children ?? [], visit)
  }
}
async function removeFavoriteItem(item: SidebarMenuItem): Promise<void> {
  const empNo = authStore.user?.empNo

  if (!empNo) {
    return
  }

  await callApi(() => userFavoritesStore.removeFavorite(empNo, item.code), {
    errorToast: { text: '즐겨찾기 해제에 실패했습니다.' },
  })
}

function findActiveSidebarChain(items: SidebarMenuItem[]): SidebarMenuItem[] {
  for (const item of items) {
    const childChain = findActiveSidebarChain(item.children)

    if (childChain.length > 0) {
      return [item, ...childChain]
    }

    if (isPathActive(item.path)) {
      return [item]
    }
  }

  return []
}

// 현재 경로가 속한 그룹은 자동으로 펼친다.
watch(
  [sidebarMenuItems, () => route.path],
  ([items]) => {
    const activeParentCodes = findActiveSidebarChain(items)
      .filter((item) => hasChildren(item))
      .map((item) => item.code)

    if (activeParentCodes.every((code) => expandedCodes.value.has(code))) {
      return
    }

    expandedCodes.value = new Set([...expandedCodes.value, ...activeParentCodes])
  },
  { immediate: true },
)

onMounted(async () => {
  // 서브라인·호기 메뉴용 전역 트리는 메뉴 조회를 기다리지 않고 함께 요청한다.
  // (조회 필터·PMI 도크가 같은 트리를 요청 중이면 store가 한 번만 보낸다)
  mapNodeTreeStore.loadMapNodeTree(false, true)
  await menuStore.loadMenuTree()
})
</script>

<style scoped lang="scss">
.main-snb {
  position: relative;
  flex: 0 0 var(--main-snb-width, 210px);
  width: var(--main-snb-width, 210px);
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  padding: 16px 8px;
  background-color: var(--color-neutral-white);
  border-radius: 16px;
  box-shadow: 0 0 20px 0 rgb(35 55 106 / 10%);
  overflow: hidden;
  transition:
    transform 240ms ease,
    opacity 180ms ease;

  &__top {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 12px;
    width: 100%;
    min-height: 0;
  }

  &__switch {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-width: 0;
    padding: 4px 0;
    border-radius: 20px;
  }

  &__tabs {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  &__tab {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    height: 26px;
    padding: 6px 8px;
    white-space: nowrap;
    border-radius: 8px;
    opacity: 0.8;

    &--active {
      background-color: var(--color-neutral-gray-150);
    }
  }

  &__arrows {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: 0 0 auto;
  }

  &__arrow-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background-color: transparent;
    border: 0;
    cursor: pointer;
  }

  &__nav {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 8px;
    width: calc(100% + 8px);
    min-width: 0;
    min-height: 0;
    margin-right: -8px;
    padding: 0 0 48px;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-width: thin;
  }

  &__menu-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: 0 8px;
  }

  &__flyout {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px;
  }

  &__flyout-item {
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 32px;
    min-width: 0;
    padding: 0 8px;
    border: 0;
    border-radius: 8px;
    color: var(--color-neutral-gray-800);
    background-color: transparent;
    text-align: left;
    text-decoration: none;
    cursor: pointer;

    &:hover {
      background-color: var(--color-neutral-gray-150);
    }

    &--active {
      color: var(--color-primary-500);
      background-color: var(--color-primary-100);
    }
  }

  &__favorite-item {
    margin: 0 8px;
  }

  &__submenu-stack,
  &__third-menu-stack {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }

  &__submenu,
  &__third-menu {
    width: 100%;
    min-width: 0;
  }

  &__menu-item,
  &__submenu-item,
  &__third-menu-item {
    display: flex;
    align-items: center;
    min-width: 0;
    width: 178px;
    height: 32px;
    color: var(--color-neutral-black);
    background-color: var(--color-neutral-white);
    border-radius: 8px;
    text-decoration: none;
    text-align: left;
  }

  &__menu-item {
    gap: 8px;
    padding-right: 12px;
  }

  &--compact {
    flex-basis: 80px;
    width: 80px;

    .main-snb__nav {
      width: 100%;
      margin-right: 0;
    }

    .main-snb__menu-group {
      padding-right: 4px;
      padding-left: 4px;
    }

    .main-snb__menu-item {
      flex-direction: column;
      justify-content: center;
      gap: 4px;
      width: 56px;
      height: 56px;
      min-height: 56px;
      box-sizing: border-box;
      padding: 6px 0;
      color: var(--color-neutral-gray-500);

      &:hover {
        background-color: var(--color-neutral-gray-150);
      }

      &--active {
        color: var(--color-primary-500);
        background-color: var(--color-primary-100);
      }
    }

    .main-snb__menu-label {
      flex: 0 0 auto;
      width: 56px;
      max-width: 56px;
      min-width: 0;
      overflow: hidden;
      text-align: center;
    }
  }

  // 펼침/접힘 토글 아이콘. 이동(RouterLink)과 분리되어 펼침만 담당한다.
  &__toggle {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    padding: 0;
    color: inherit;
    background-color: transparent;
    border: 0;
    cursor: pointer;
  }

  &__favorite-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 178px;
    height: 32px;
    min-width: 0;
    overflow: hidden;
    color: var(--color-neutral-black);
    background-color: var(--color-neutral-white);
    border-radius: 8px;
  }

  &__favorite-link {
    display: flex;
    flex: 1 1 0;
    align-items: center;
    min-width: 0;
    height: 100%;
    color: inherit;
    text-align: left;
    text-decoration: none;

    &--active {
      color: var(--color-primary-500);
    }
  }

  &__favorite-label {
    flex: 1 1 0;
    min-width: 0;
    text-align: left;
  }

  &__favorite-remove {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    padding: 0;
    color: var(--color-neutral-black);
    background-color: transparent;
    border: 0;
    cursor: pointer;
  }

  &__menu-label,
  &__submenu-label,
  &__third-menu-label {
    flex: 1 1 0;
    min-width: 0;
    text-align: left;
  }

  &__submenu-item {
    gap: 8px;
    padding-right: 12px;
    padding-left: 24px;
    justify-content: flex-start;

    &--active {
      color: var(--color-primary-500);
      background-color: var(--color-primary-100);
    }
  }

  &__third-menu-item {
    justify-content: space-between;
    padding: 4px 16px 4px 48px;

    &--active {
      color: var(--color-primary-500);
      background-color: var(--color-primary-100);
    }
  }

  &__station-menu-item {
    padding-left: 64px;
  }

  &__close-area {
    position: absolute;
    right: 12px;
    bottom: 12px;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    justify-content: center;
  }

  &__close-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-400);
    border-radius: 999px;
  }

  // 접힘: 컬럼 폭을 차지하지 않고 토글 버튼만 메인 영역 좌하단에 띄운다.
  &--collapsed {
    position: absolute;
    left: 0;
    bottom: 0;
    z-index: 20;
    width: auto;
    height: auto;
    padding: 0;
    background-color: transparent;
    border-radius: 0;
    box-shadow: none;

    .main-snb__close-area {
      position: static;
      width: auto;
      height: auto;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
    }
  }
}
</style>
