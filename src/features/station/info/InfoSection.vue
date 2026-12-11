<template>
  <aside class="info-section">
    <AppSegmentedTabs
      v-model="activeTab"
      :items="tabs"
      aria-label="스테이션 상세 탭"
      class="info-section__tabs"
    />

    <div class="info-section__body">
      <ImagePanel />
      <LatestAlarmPanel />
      <PmModulePanel />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { AppSegmentedTabs } from '@/components/app'

import ImagePanel from './ImagePanel.vue'
import LatestAlarmPanel from './LatestAlarmPanel.vue'
import PmModulePanel from './PmModulePanel.vue'

export type StationDetailTabName = 'exploration' | 'statistics' | 'history' | 'info'

const activeTab = defineModel<StationDetailTabName>('activeTab', { required: true })

const tabs: { label: string; value: StationDetailTabName }[] = [
  { label: 'Exploration', value: 'exploration' },
  { label: 'Statistics', value: 'statistics' },
  { label: 'History', value: 'history' },
  { label: 'Info', value: 'info' },
]
</script>

<style scoped lang="scss">
.info-section {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 16px;
  width: 281px;
  height: 100%;
  min-width: 0;

  &__tabs {
    flex-shrink: 0;
  }

  &__body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 22px;
    min-height: 0;
  }
}
</style>
