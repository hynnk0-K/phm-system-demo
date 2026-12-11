<template>
  <div class="home-board-page">
    <!-- 요약 영역 (보드 펼치기 시 접힘) -->
    <AppCollapseTransition :visible="!isSummaryExpanded" class="home-board-page__summary">
      <div class="home-board-page__summary-content">
        <!-- 첫번째 요약영역: 전체 설비 상태 + 기간 알람 -->
        <DashboardOverviewSection :group-node-items="groupNodeItems" />

        <!-- 두번째 요약영역: 진단/PM4.0 KPI -->
        <DashboardKpiSection />
      </div>
    </AppCollapseTransition>

    <!-- 종합현황 상태 보드 -->
    <div class="home-board-page__board">
      <StatusBoardSection v-model:expanded="isSummaryExpanded" :group-node-items="groupNodeItems" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { type DashboardOverviewResponse, getDashboardOverview } from '@/apis/dashboard/dashboardApi'
import { AppCollapseTransition } from '@/components/app'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import DashboardOverviewSection from '@/features/dashboard/components/overview/DashboardOverviewSection.vue'
import DashboardKpiSection from '@/features/dashboard/home/components/kpi/DashboardKpiSection.vue'
import StatusBoardSection from '@/features/dashboard/home/components/status-board/StatusBoardSection.vue'
import { callApi } from '@/utils/api/callApi'

const groupNodeItems = ref<DashboardOverviewResponse[]>([])
const isSummaryExpanded = ref(false)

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
.home-board-page {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: 16px;
  height: 100%;
  min-height: 100%;
  overflow: hidden;

  &__summary {
    flex: 0 0 auto;
    min-width: 0;
  }

  &__summary-content {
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
