<template>
  <div class="dashboard-layout">
    <AppCollapseTransition :visible="!isSummaryExpanded" class="dashboard-layout__collapsible">
      <div class="dashboard-layout__collapsible-content">
        <!-- 종합 통계 -->
        <DashboardOverviewSection
          :group-node-items="groupNodeItems"
          :selected-node-id="selectedNodeId"
        />

        <!-- KPI -->
        <DashboardKpiSection />
      </div>
    </AppCollapseTransition>

    <!-- 라우트별 보드 영역 -->
    <div class="dashboard-layout__board">
      <RouterView />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import { type DashboardOverviewResponse, getDashboardOverview } from '@/apis/dashboard/dashboardApi'
import { AppCollapseTransition } from '@/components/app'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import DashboardKpiSection from '@/features/_deprecated/dashboard/kpi/DashboardKpiSection.vue'
import DashboardOverviewSection from '@/features/_deprecated/dashboard/overview/DashboardOverviewSection.vue'
import { provideDashboardContext } from '@/features/_deprecated/dashboard/useDashboardContext'
import { callApi } from '@/utils/api/callApi'

const route = useRoute()
const groupNodeItems = ref<DashboardOverviewResponse[]>([])
const isSummaryExpanded = ref(false)

const selectedNodeId = computed<number | undefined>(() => {
  const raw = route.params.nodeId
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
})

provideDashboardContext({ groupNodeItems, selectedNodeId, isSummaryExpanded })

async function loadDashboardOverview(): Promise<void> {
  const result = await callApi(() => getDashboardOverview(), {
    errorToast: { text: '종합현황을 불러오지 못했습니다.' },
  })
  if (!result) return

  groupNodeItems.value = result
}

onMounted(loadDashboardOverview)

useAutoRefresh(loadDashboardOverview)
</script>

<style scoped lang="scss">
.dashboard-layout {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: 16px;
  height: 100%;
  min-height: 100%;
  overflow: hidden;

  &__collapsible {
    flex: 0 0 auto;
    min-width: 0;
  }

  &__collapsible-content {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  &__board {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
  }
}
</style>
