<template>
  <ContentSurface class="dashboard-overview-section">
    <TotalEquipmentStatusStatsPanel
      :group-node-items="groupNodeItems"
      :selected-node-id="selectedNodeId"
    />
    <PeriodAlarmStatsPanel :group-node-items="groupNodeItems" :active-node-id="selectedNodeId" />
  </ContentSurface>
</template>

<script setup lang="ts">
import type { DashboardOverviewResponse } from '@/apis/dashboard/dashboardApi'
import { ContentSurface } from '@/components/common/layout'
import PeriodAlarmStatsPanel from '@/features/_deprecated/dashboard/overview/PeriodAlarmStatsPanel.vue'
import TotalEquipmentStatusStatsPanel from '@/features/_deprecated/dashboard/overview/TotalEquipmentStatusStatsPanel.vue'

defineProps<{
  groupNodeItems: DashboardOverviewResponse[]
  selectedNodeId?: number
}>()
</script>

<style scoped lang="scss">
.dashboard-overview-section {
  display: flex;
  gap: 16px;
  padding: 16px;
}
</style>
