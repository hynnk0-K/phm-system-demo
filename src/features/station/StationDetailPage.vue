<template>
  <div class="station-detail-page">
    <PageHeaderContent v-if="activeTab !== 'info'">
      <ExplorationFilter
        v-if="activeTab === 'exploration'"
        v-model:period="explorationFilters.period"
        @search="handleSearch"
        @tag-setting="handleTagSetting"
      />
      <StatisticsFilter
        v-else-if="activeTab === 'statistics'"
        v-model:period="statisticsPeriod"
        @tag-setting="handleTagSetting"
      />
      <HistoryFilter
        v-else-if="activeTab === 'history'"
        v-model:period="historyFilters.period"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="station-detail-page__content">
      <InfoSection v-model:active-tab="activeTab" />
      <BoardSection
        :active-tab="activeTab"
        :history-period="historyFilters.period"
        :history-search-key="historySearchKey"
      />
    </ContentSurface>

    <TagSettingsModal v-model="tagSettingsModalOpen" />
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'

import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import BoardSection from '@/features/station/board/BoardSection.vue'
import TagSettingsModal from '@/features/station/board/TagSettingsModal.vue'
import ExplorationFilter from '@/features/station/header/ExplorationFilter.vue'
import HistoryFilter from '@/features/station/header/HistoryFilter.vue'
import StatisticsFilter, {
  type StatisticsPeriodValue,
} from '@/features/station/header/StatisticsFilter.vue'
import type { StationDetailTabName } from '@/features/station/info/InfoSection.vue'
import InfoSection from '@/features/station/info/InfoSection.vue'

const activeTab = ref<StationDetailTabName>('exploration')
const explorationFilters = reactive<{ period: AppDateRangeValue }>({
  period: ['2026.01.23', '2026.01.23'],
})
const historyFilters = reactive<{ period: AppDateRangeValue }>({
  period: ['2026.05.01', '2026.05.30'],
})
const statisticsPeriod = ref<StatisticsPeriodValue>('1d')
const tagSettingsModalOpen = ref(false)
const historySearchKey = ref(0)

function handleTagSetting() {
  tagSettingsModalOpen.value = true
}

function handleSearch() {
  if (activeTab.value === 'history') {
    historySearchKey.value += 1
    return
  }

  // TODO: 스테이션 상세 조회 API 연동 시 검색 조건을 적용한다.
}
</script>

<style scoped lang="scss">
.station-detail-page {
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__content {
    display: flex;
    align-items: stretch;
    gap: 16px;
    flex: 1 1 0;
    min-height: 0;
    padding: 16px;
  }
}
</style>
