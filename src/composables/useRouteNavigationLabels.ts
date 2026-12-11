import { useI18n } from 'vue-i18n'
import { type RouteLocationNormalizedLoaded, type RouteRecordName, useRoute } from 'vue-router'

import type { MenuTreeItem } from '@/apis/menus/menuApi'
import type { AppBreadcrumbItem } from '@/components/app/AppBreadcrumb.vue'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'
import { useMenuStore } from '@/stores/menu'
import { DASHBOARD_OVERVIEW_MENU_CODE, withPlcLabelPrefix } from '@/utils/menu'

// 현재 라우트, 메뉴 트리, 설비 트리, i18n을 조합해 탭/브레드크럼 표시 라벨을 만든다.
export interface MainPageTabItem {
  label: string
  path: string
  i18nCode?: string
  menuCode?: string
  stationId?: number
  nodeId?: number
}

// 라우트 기반 탭/브레드크럼 라벨 계산 유틸을 제공하는 composable
export function useRouteNavigationLabels() {
  const route = useRoute()
  const { t } = useI18n()
  const mapNodeTreeStore = useMapNodeTreeStore()
  const menuStore = useMenuStore()

  // 라우트 표시에 필요한 메뉴/맵노드 트리 데이터를 미리 로드
  async function loadRouteNavigationData(): Promise<void> {
    const loaders: Promise<unknown>[] = [menuStore.loadMenuTree()]

    // 스테이션/대시보드 노드(서브라인 등 메뉴에 없는 노드) 라벨은 맵노드 트리에서 가져온다.
    if (route.name === 'station-detail' || isDashboardNodeRoute(route.name)) {
      loaders.push(mapNodeTreeStore.loadMapNodeTree())
    }

    await Promise.allSettled(loaders)
  }

  // 현재 라우트에 맞는 브레드크럼 항목 목록을 반환
  function getRouteBreadcrumbItems(): AppBreadcrumbItem[] {
    if (route.name === 'station-detail') {
      return getStationBreadcrumbItems(route)
    }

    if (isDashboardNodeRoute(route.name)) {
      return getDashboardNodeBreadcrumbItems(route)
    }

    return menuStore.getActiveMenuChain(route.path).map((item) => ({ label: t(item.i18nCode) }))
  }

  // 현재 라우트에 해당하는 메인 페이지 탭 항목을 생성
  function getRouteTabItem(): MainPageTabItem | undefined {
    if (isDashboardNodeRoute(route.name)) {
      return getDashboardNodeRouteTabItem(route)
    }

    if (route.name === 'station-detail') {
      return getStationRouteTabItem(route)
    }

    const menuItem = menuStore.getActiveMenuItem(route.path)

    if (menuItem) {
      return {
        i18nCode: menuItem.i18nCode,
        label: t(menuItem.i18nCode),
        path: route.fullPath,
      }
    }

    return typeof route.name === 'string' ? { label: route.name, path: route.fullPath } : undefined
  }

  // 탭 라벨은 해당 메뉴 이름만 표시
  function getPageTabLabel(item: MainPageTabItem): string {
    // 이전에 라우트 이름으로 저장된 호기 탭도 트리 로드 후 실제 이름으로 표시한다.
    const machinePath = getTabRoutePath(item.path).match(/^\/machine\/([^/]+)$/)
    if (machinePath) {
      const nodeId = mapNodeTreeStore.getNodeIdByCode(decodeURIComponent(machinePath[1]), 'STATION')
      return nodeId !== undefined
        ? (mapNodeTreeStore.getMapNodeChain(nodeId).at(-1)?.name ?? item.label)
        : item.label
    }
    if (item.stationId) {
      return getStationTabLabel(item.stationId) ?? item.label
    }

    // 메뉴에 없는 노드(서브라인 등) 탭은 맵노드 트리 이름으로 표시한다.
    if (item.nodeId !== undefined) {
      return mapNodeTreeStore.getMapNodeChain(item.nodeId).at(-1)?.name ?? item.label
    }

    const menuItem = menuStore.getActiveMenuChain(getTabRoutePath(item.path)).at(-1)
    const baseLabel = menuItem
      ? t(menuItem.i18nCode)
      : item.i18nCode
        ? t(item.i18nCode)
        : item.label

    // PLC 백업 모니터링 탭은 대시보드 탭과 라벨이 겹치므로 "PLC-" 접두사로 구분한다.
    return withPlcLabelPrefix(baseLabel, item.path)
  }

  // 기존 탭 목록의 i18n 코드를 최신 메뉴 트리 기준으로 동기화
  function syncMenuTabLabels(items: MainPageTabItem[]): MainPageTabItem[] {
    return items.map((item) => {
      const menuItem = item.menuCode
        ? menuStore.getMenuChainByCode(item.menuCode).at(-1)
        : menuStore.getActiveMenuItem(getTabRoutePath(item.path))

      return menuItem ? { ...item, i18nCode: menuItem.i18nCode } : item
    })
  }

  // 스테이션 상세 화면용 브레드크럼 항목을 구성
  function getStationBreadcrumbItems(
    currentRoute: RouteLocationNormalizedLoaded,
  ): AppBreadcrumbItem[] {
    const stationId = getRouteStationId(currentRoute)

    if (!stationId) {
      return []
    }

    const displayChain = getStationDisplayChain(stationId)

    if (displayChain.length > 0) {
      return displayChain.map((item) => ({ label: item.name }))
    }

    const tabTitle = getQueryString(currentRoute.query.tabTitle)

    return tabTitle ? [{ label: tabTitle }] : []
  }

  // 스테이션 상세 라우트를 탭 항목으로 변환
  function getStationRouteTabItem(
    currentRoute: RouteLocationNormalizedLoaded,
  ): MainPageTabItem | undefined {
    const stationId = getRouteStationId(currentRoute)

    if (!stationId) {
      return undefined
    }

    return {
      label: getStationTabLabel(stationId) ?? getQueryString(currentRoute.query.tabTitle) ?? '',
      path: currentRoute.fullPath,
      stationId,
    }
  }

  // 스테이션 탭 라벨은 "그룹명-스테이션명" 형식으로 표시
  function getStationTabLabel(stationId: number): string | undefined {
    const displayChain = getStationDisplayChain(stationId)
    const stationName = displayChain.at(-1)?.name
    const groupName = displayChain[0]?.name

    if (!stationName) {
      return undefined
    }

    return groupName && groupName !== stationName ? `[${groupName}]-${stationName}` : stationName
  }

  // 스테이션 표시용으로 사용할 노드 체인(최상위 루트 제외)을 반환
  function getStationDisplayChain(stationId: number) {
    const chain = mapNodeTreeStore.getMapNodeChain(stationId)

    return chain.length > 1 ? chain.slice(1) : chain
  }

  // 대시보드 노드(메인라인/서브라인) 메뉴 체인을 찾는다.
  // 메뉴가 nodeId 필드로 매핑돼 있으면 그걸 쓰고, 없으면 경로로 찾는다.
  function getDashboardNodeMenuChain(currentRoute: RouteLocationNormalizedLoaded): MenuTreeItem[] {
    const nodeId = getRouteNodeId(currentRoute)
    const byNodeId = nodeId !== undefined ? menuStore.getMenuChainByNodeId(nodeId) : []

    if (byNodeId.length > 0) {
      return byNodeId
    }

    return menuStore.getActiveMenuChain(getTabRoutePath(currentRoute.path))
  }

  // 대시보드 노드(메인라인/서브라인) 화면용 브레드크럼 항목을 구성
  function getDashboardNodeBreadcrumbItems(
    currentRoute: RouteLocationNormalizedLoaded,
  ): AppBreadcrumbItem[] {
    const menuChain = getDashboardNodeMenuChain(currentRoute)

    if (menuChain.length > 1 && currentRoute.name !== 'dashboard-station') {
      return menuChain.map((item) => ({ label: t(item.i18nCode) }))
    }

    // 메뉴에 없는 노드(서브라인 등)는 종합현황 + 맵노드 트리(메인라인 이하) 체인으로 구성한다.
    const overviewMenu = menuStore.getMenuChainByCode(DASHBOARD_OVERVIEW_MENU_CODE).at(-1)
    const nodeId = getRouteNodeId(currentRoute)
    const nodeChain = nodeId !== undefined ? mapNodeTreeStore.getMapNodeChain(nodeId) : []
    // PLANT/SHOP 등 상위 노드는 빼고 메인라인부터 표시한다.
    const lineNames = nodeChain
      .filter((node) => node.nodeType !== 'PLANT' && node.nodeType !== 'SHOP')
      .map((node) => node.name)

    const currentMenu = menuChain.at(-1)
    const tailLabels =
      lineNames.length > 0 ? lineNames : currentMenu ? [t(currentMenu.i18nCode)] : []
    const labels = [overviewMenu ? t(overviewMenu.i18nCode) : '', ...tailLabels]

    return labels.filter((label): label is string => Boolean(label)).map((label) => ({ label }))
  }

  // 대시보드 노드(메인라인/서브라인) 라우트를 탭 항목으로 변환
  function getDashboardNodeRouteTabItem(
    currentRoute: RouteLocationNormalizedLoaded,
  ): MainPageTabItem | undefined {
    const menuItem = getDashboardNodeMenuChain(currentRoute).at(-1)

    if (menuItem && currentRoute.name !== 'dashboard-station') {
      return {
        i18nCode: menuItem.i18nCode,
        label: t(menuItem.i18nCode),
        menuCode: menuItem.code,
        path: currentRoute.fullPath,
      }
    }

    // 서브라인처럼 메뉴에 없는 노드는 맵노드 트리에서 이름을 가져와 탭으로 표시한다.
    const nodeId = getRouteNodeId(currentRoute)
    const nodeName =
      nodeId !== undefined ? mapNodeTreeStore.getMapNodeChain(nodeId).at(-1)?.name : undefined

    if (!nodeName) {
      return undefined
    }

    return {
      label: nodeName,
      path: currentRoute.fullPath,
      nodeId,
    }
  }

  // 대시보드 노드 라우트(:nodeCode)의 code 를 내부 노드 id 로 변환한다.
  // 라우트 이름으로 노드 타입을 좁혀 코드 충돌을 피한다.
  function getRouteNodeId(currentRoute: RouteLocationNormalizedLoaded): number | undefined {
    const code = getQueryString(currentRoute.params.nodeCode)
    if (!code) return undefined

    if (currentRoute.name === 'dashboard-station') {
      const stationCode = getQueryString(currentRoute.params.stationCode)
      return stationCode ? mapNodeTreeStore.getStationNodeIdByCode(code, stationCode) : undefined
    }

    const nodeType = currentRoute.name === 'mainline' ? 'MAINLINE' : 'SUBLINE'
    return mapNodeTreeStore.getNodeIdByCode(code, nodeType)
  }

  return {
    getPageTabLabel,
    getRouteBreadcrumbItems,
    getRouteTabItem,
    loadRouteNavigationData,
    syncMenuTabLabels,
  }
}

// 메인라인/서브라인 노드 대시보드 라우트인지 확인
function isDashboardNodeRoute(name: RouteRecordName | null | undefined): boolean {
  return name === 'mainline' || name === 'subline' || name === 'dashboard-station'
}

// 라우트 params에서 stationId를 숫자로 파싱
function getRouteStationId(route: RouteLocationNormalizedLoaded): number | undefined {
  const raw = route.params.stationId
  const stationId = Number(Array.isArray(raw) ? raw[0] : raw)

  return Number.isFinite(stationId) ? stationId : undefined
}

// 쿼리/파라미터 값에서 trim된 문자열만 안전하게 추출
function getQueryString(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value

  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
}

// 탭 경로 매칭을 위해 쿼리/해시를 제거한 순수 경로를 반환
function getTabRoutePath(path: string): string {
  return path.split(/[?#]/)[0] ?? path
}
