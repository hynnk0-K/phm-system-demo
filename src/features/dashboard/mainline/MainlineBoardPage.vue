<template>
  <div class="mainline-board-page">
    <AppCollapseTransition :visible="!isSummaryExpanded" class="mainline-board-page__summary">
      <div class="mainline-board-page__summary-content">
        <DashboardOverviewSection
          :group-node-items="groupNodeItems"
          :selected-node-id="selectedNodeId"
          :show-alarm-tabs="false"
          group-node-type="MAINLINE"
        />
      </div>
    </AppCollapseTransition>

    <div class="mainline-board-page__board">
      <SubLineListPanel v-model:selected-subline-id="selectedSublineId" :node-id="selectedNodeId" />
      <DrawingBoardSection
        v-model:expanded="isSummaryExpanded"
        class="mainline-board-page__drawing"
        :node-id="selectedNodeId"
        :active-link-id="selectedSublineId"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

import { type DashboardOverviewResponse, getDashboardOverview } from '@/apis/dashboard/dashboardApi'
import { AppCollapseTransition } from '@/components/app'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { useRouteNodeId } from '@/composables/useRouteNodeId'
import DashboardOverviewSection from '@/features/dashboard/components/overview/DashboardOverviewSection.vue'
import DrawingBoardSection from '@/features/dashboard/mainline/DrawingBoardSection.vue'
import SubLineListPanel from '@/features/dashboard/mainline/SubLineListPanel.vue'
import { callApi } from '@/utils/api/callApi'

const groupNodeItems = ref<DashboardOverviewResponse[]>([])
const isSummaryExpanded = ref(false)
// 서브라인 목록에서 선택한 서브라인 — 도면 마커 활성화용. 메인라인이 바뀌면 초기화
const selectedSublineId = ref<number>()

// URL 의 :nodeCode(메인라인 code) → 내부 노드 id
const selectedNodeId = useRouteNodeId('MAINLINE')

watch(selectedNodeId, () => {
  selectedSublineId.value = undefined
})

async function loadDashboardOverview(): Promise<void> {
  // 메인라인 화면은 메인라인 단위로 조회한다.
  const result = await callApi(() => getDashboardOverview({ nodeType: 'MAINLINE' }), {
    errorToast: { text: '종합현황을 불러오지 못했습니다.' },
  })
  if (!result) return

  groupNodeItems.value = result
}

onMounted(loadDashboardOverview)

useAutoRefresh(loadDashboardOverview)
</script>

<style scoped lang="scss">
.mainline-board-page {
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
    gap: 16px;
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
  }

  &__drawing {
    flex: 1 1 auto;
    min-width: 0;
  }
}
</style>
