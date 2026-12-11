import type { MenuTreeItem } from '@/apis/menus/menuApi'

export const ADMIN_MENU_CODE = 'SCR0001'
export const DASHBOARD_OVERVIEW_MENU_CODE = 'SCR0002'

// 서브라인 대시보드 경로 베이스. (메인라인은 BE 메뉴 url 을 그대로 쓴다)
export const SUBLINE_NODE_BASE_PATH = '/subline'
// 메뉴 url(/mainline/{id} | /subline/{id} | /plc-monitoring/{id})에서 nodeId를 추출할 때 사용한다.
// 일부 메뉴 데이터는 선행 슬래시 없이 내려올 수 있어 두 형식을 모두 허용한다.
const NODE_PATH_PATTERN = /^\/?(mainline|subline|plc-monitoring)\/(\d+)\/?(?:[?#].*)?$/

const PLC_MONITORING_PATH_PREFIX = '/plc-monitoring/'

// PLC 백업 모니터링 노드 경로 여부. 대시보드 메뉴와 라벨(전극 등)이 겹쳐 구분이 필요하다.
export function isPlcMonitoringPath(path: string | undefined): boolean {
  if (!path) {
    return false
  }

  const purePath = path.split(/[?#]/)[0] ?? path
  return purePath.startsWith(PLC_MONITORING_PATH_PREFIX)
}

// PLC 모니터링 경로면 라벨에 "PLC-" 접두사를 붙여 대시보드 메뉴와 구분한다. (탭/즐겨찾기 평면 목록 공용)
export function withPlcLabelPrefix(label: string, path: string | undefined): string {
  return isPlcMonitoringPath(path) ? `PLC-${label}` : label
}

// 메뉴가 가리키는 맵 노드 ID를 구한다.
export function getMenuNodeId(item: MenuTreeItem): number | undefined {
  if (item.nodeId != null) {
    return item.nodeId
  }

  const match = item.url ? NODE_PATH_PATTERN.exec(item.url) : null
  return match ? Number(match[2]) : undefined
}

// 메뉴 아이템의 실제 라우팅 경로를 결정한다.
export function resolveMenuItemPath(item: MenuTreeItem): string | undefined {
  // 기존 메뉴 데이터가 숫자 nodeId 경로를 내려줘도, 라우트는 nodeCode를 사용한다.
  // 예: /mainline/10367 + nodeCode=1EL → /mainline/1EL
  const nodePath = item.url ? NODE_PATH_PATTERN.exec(item.url) : null
  if (nodePath && item.nodeCode) {
    return `/${nodePath[1]}/${item.nodeCode}`
  }

  // 백엔드가 code 기반 경로(예: /mainline/1EL)를 url 로 직접 내려주면 그대로 사용한다.
  // (서브라인은 메뉴가 아니라 mapNode 로 사이드바에 붙고 /subline/{code} 로 라우팅된다)
  if (item.url && item.url !== '/') {
    return item.url
  }

  // url 이 "/" 인 경우: 실제 화면(MENU)만 종합현황(홈)으로 라우팅한다.
  // DIRECTORY 의 "/" 는 자식을 묶기 위한 placeholder 이므로 이동시키지 않는다.
  if (item.url === '/' && item.menuType === 'MENU') {
    return '/'
  }

  return undefined
}

// 경로 비교가 흔들리지 않도록 끝의 슬래시를 제거한다.
function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith('/')) {
    return path.slice(0, -1)
  }

  return path
}

// 현재 경로가 메뉴 경로와 같거나 그 하위 경로인지 확인한다.
function isSameOrChildPath(currentPath: string, menuPath: string): boolean {
  const normalizedCurrentPath = normalizePath(currentPath)
  const normalizedMenuPath = normalizePath(menuPath)

  return (
    normalizedCurrentPath === normalizedMenuPath ||
    normalizedCurrentPath.startsWith(`${normalizedMenuPath}/`)
  )
}

// 현재 경로가 메뉴 본인 또는 하위 메뉴 경로에 포함되는지 확인한다.
export function isMenuItemActive(item: MenuTreeItem, currentPath: string): boolean {
  const path = resolveMenuItemPath(item)
  if (path && isSameOrChildPath(currentPath, path)) {
    return true
  }

  return item.children?.some((child) => isMenuItemActive(child, currentPath)) ?? false
}

// 현재 경로에 해당하는 메뉴 체인(루트 → 활성 메뉴)을 깊이 우선으로 찾는다.
export function findActiveMenuChain(
  menuItems: MenuTreeItem[],
  currentPath: string,
): MenuTreeItem[] {
  for (const item of menuItems) {
    const childChain = findActiveMenuChain(item.children ?? [], currentPath)

    if (childChain.length > 0) {
      return [item, ...childChain]
    }

    const path = resolveMenuItemPath(item)
    const isActivePath = Boolean(path && isSameOrChildPath(currentPath, path))

    if (isActivePath) {
      return [item]
    }
  }

  return []
}

// 현재 경로에 해당하는 가장 말단(leaf) 활성 메뉴를 반환한다.
export function findActiveMenuItem(
  menuItems: MenuTreeItem[],
  currentPath: string,
): MenuTreeItem | undefined {
  return findActiveMenuChain(menuItems, currentPath).at(-1)
}

// 특정 메뉴 코드에 해당하는 메뉴 체인(루트 → 해당 메뉴)을 찾는다.
export function findMenuChainByCode(menuItems: MenuTreeItem[], menuCode: string): MenuTreeItem[] {
  for (const item of menuItems) {
    if (item.code === menuCode) {
      return [item]
    }

    const childChain = findMenuChainByCode(item.children ?? [], menuCode)

    if (childChain.length > 0) {
      return [item, ...childChain]
    }
  }

  return []
}

// 특정 노드 ID에 매핑된 메뉴 체인(루트 → 해당 메뉴)을 찾는다.
export function findMenuChainByNodeId(menuItems: MenuTreeItem[], nodeId: number): MenuTreeItem[] {
  for (const item of menuItems) {
    if (item.nodeId === nodeId) {
      return [item]
    }

    const childChain = findMenuChainByNodeId(item.children ?? [], nodeId)

    if (childChain.length > 0) {
      return [item, ...childChain]
    }
  }

  return []
}
