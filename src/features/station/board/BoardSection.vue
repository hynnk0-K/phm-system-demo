<template>
  <section class="board-section">
    <ExplorationSection v-if="activeTab === 'exploration'" />
    <StatisticsSection v-else-if="activeTab === 'statistics'" />
    <HistorySection
      v-else-if="activeTab === 'history'"
      :period="historyPeriod"
      :search-key="historySearchKey"
    />
    <!-- TODO: info 탭별 보드 영역은 추후 구현 -->
  </section>
</template>

<script setup lang="ts">
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import type { StationDetailTabName } from '@/features/station/info/InfoSection.vue'

import ExplorationSection from './exploration/ExplorationSection.vue'
import HistorySection from './history/HistorySection.vue'
import StatisticsSection from './statistics/StatisticsSection.vue'

defineProps<{
  activeTab: StationDetailTabName
  historyPeriod: AppDateRangeValue
  historySearchKey: number
}>()
</script>

<style scoped lang="scss">
.board-section {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
</style>
