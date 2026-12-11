import { inject, type InjectionKey, provide, type Ref } from 'vue'

import type { DashboardOverviewResponse } from '@/apis/dashboard/dashboardApi'

export interface DashboardContext {
  groupNodeItems: Ref<DashboardOverviewResponse[]>
  selectedNodeId: Ref<number | undefined>
  isSummaryExpanded: Ref<boolean>
}

const KEY: InjectionKey<DashboardContext> = Symbol('dashboard-context')

export function provideDashboardContext(ctx: DashboardContext): void {
  provide(KEY, ctx)
}

export function useDashboardContext(): DashboardContext {
  const ctx = inject(KEY)
  if (!ctx) {
    throw new Error('useDashboardContext must be used inside DashboardLayout')
  }
  return ctx
}
