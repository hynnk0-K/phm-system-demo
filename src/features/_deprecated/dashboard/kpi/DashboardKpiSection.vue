<template>
  <ContentSurface class="dashboard-kpi-section">
    <DiagnosisListKpiPanel />
    <DowntimePreventionAmountKpiPanel />
    <DiagnosisReasonTop5KpiPanel />
    <Pm40ConsistencyKpiPanel />
  </ContentSurface>
</template>

<script setup lang="ts">
import { ContentSurface } from '@/components/common/layout'
import DiagnosisListKpiPanel from '@/features/_deprecated/dashboard/kpi/DiagnosisListKpiPanel.vue'
import DiagnosisReasonTop5KpiPanel from '@/features/_deprecated/dashboard/kpi/DiagnosisReasonTop5KpiPanel.vue'
import DowntimePreventionAmountKpiPanel from '@/features/_deprecated/dashboard/kpi/DowntimePreventionAmountKpiPanel.vue'
import Pm40ConsistencyKpiPanel from '@/features/_deprecated/dashboard/kpi/Pm40ConsistencyKpiPanel.vue'
</script>

<style scoped lang="scss">
.dashboard-kpi-section {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  height: 244px;
  padding: 16px;
}
</style>
