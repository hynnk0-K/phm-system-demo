import { ref } from 'vue'

import type { MainPageTabItem } from '@/composables/useRouteNavigationLabels'

const pageTabs = ref<MainPageTabItem[]>([])

export function usePageTabs() {
  return { pageTabs }
}

export function pageTabPath(path: string): string {
  return path.split(/[?#]/)[0] ?? path
}

export function pageTabCacheName(path: string): string {
  return `tab_${Array.from(pageTabPath(path), (character) => character.codePointAt(0)?.toString(16)).join('_')}`
}
