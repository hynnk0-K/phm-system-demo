<template>
  <ContentSurface class="dashboard-overview-section">
    <TotalEquipmentStatusStatsPanel
      :group-node-items="groupNodeItems"
      :selected-node-id="selectedNodeId"
    />
    <PeriodAlarmStatsPanel
      :group-node-items="groupNodeItems"
      :selected-node-id="selectedNodeId"
      :show-tabs="showAlarmTabs"
      :title="alarmTitle"
      :group-node-type="groupNodeType"
    />
  </ContentSurface>
</template>

<script setup lang="ts">
import type { DashboardOverviewResponse, GroupNodeType } from '@/apis/dashboard/dashboardApi'
import { ContentSurface } from '@/components/common/layout'
import PeriodAlarmStatsPanel from '@/features/dashboard/components/overview/PeriodAlarmStatsPanel.vue'
import TotalEquipmentStatusStatsPanel from '@/features/dashboard/components/overview/TotalEquipmentStatusStatsPanel.vue'

withDefaults(
  defineProps<{
    groupNodeItems: DashboardOverviewResponse[]
    selectedNodeId?: number
    showAlarmTabs?: boolean
    // 알람건 비교 왼쪽 제목. 없으면 선택된 탭 이름을 쓴다.
    alarmTitle?: string
    // 알람건 비교 조회 단위 (메인라인 MAINLINE, 서브라인 SUBLINE). 미지정 시 빌드 환경값
    groupNodeType?: GroupNodeType
  }>(),
  {
    selectedNodeId: undefined,
    alarmTitle: undefined,
    groupNodeType: undefined,
    showAlarmTabs: true,
  },
)
</script>

<style scoped lang="scss">
.dashboard-overview-section {
  display: flex;
  gap: 16px;
  padding: 16px;
}
</style>
