<template>
  <div class="equipment-page">
    <PageHeaderContent>
      <EquipmentFilter
        :filters="filters"
        @update-filter="updateFilter"
        @search="handleSearch"
        @reset="handleReset"
      />
    </PageHeaderContent>

    <ContentSurface class="equipment-page__top">
      <EquipmentSection
        v-model:selected-equipment-id="selectedEquipmentId"
        class="equipment-page__equipment"
        :applied-filters="appliedFilters"
      />
    </ContentSurface>

    <ContentSurface class="equipment-page__bottom">
      <SplitPanel :initial-width="480" :min-start-width="360" :min-end-width="360">
        <template #start>
          <DiagSection
            class="equipment-page__diag"
            :equipment-id="selectedEquipmentId"
            :selected-diag-id="selectedDiag?.id"
            @select="handleSelectDiag"
          />
        </template>
        <template #end>
          <SensorSection
            class="equipment-page__sensor"
            :equipment-id="selectedEquipmentId"
            :equipment-diag-id="selectedDiag?.id"
            :phm-id="selectedDiag?.phmId"
            :diag-type-code="selectedDiag?.diagTypeCode"
            :type-attribute="selectedDiag?.typeAttribute"
          />
        </template>
      </SplitPanel>
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import { ContentSurface, PageHeaderContent, SplitPanel } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'

import DiagSection, { type DiagSelection } from './diag/DiagSection.vue'
import SensorSection from './diag/sensor/SensorSection.vue'
import EquipmentFilter, { type EquipmentFilterKey } from './equipment/EquipmentFilter.vue'
import EquipmentSection from './equipment/EquipmentSection.vue'

const selectedEquipmentId = ref<number>()
// 선택된 진단타입(하단 센서 목록 조회 기준)
const selectedDiag = ref<DiagSelection>()

function handleSelectDiag(diag: DiagSelection | undefined): void {
  selectedDiag.value = diag
}

// 설비가 바뀌면 진단/센서 선택 해제 (진단 목록이 새로 조회되므로)
watch(selectedEquipmentId, () => {
  selectedDiag.value = undefined
})

// 조회/초기화 시 선택(설비 > 진단 > 센서) 모두 해제
function resetSelection(): void {
  selectedEquipmentId.value = undefined
  selectedDiag.value = undefined
}

function handleSearch(): void {
  resetSelection()
  runSearch()
}

function handleReset(): void {
  resetSelection()
  runReset()
}

const {
  filters,
  appliedFilters,
  handleSearch: runSearch,
  handleReset: runReset,
  updateFilter,
} = useSearchFilter<EquipmentFilterKey>({
  fields: [
    { key: 'mainLine', label: '메인라인' },
    { key: 'subLine', label: '설비' },
    { key: 'station', label: '호기명' },
    { key: 'unit', label: '유닛' },
  ],
  // 상위 노드 변경 시 하위 선택을 초기화한다.
  cascade: ['mainLine', 'subLine', 'station', 'unit'],
})
</script>

<style scoped lang="scss">
.equipment-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;

  &__top {
    display: flex;
    flex: 1 1 0;
    min-height: 0;
    padding: 16px;
  }

  &__bottom {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    padding: 16px;
  }

  &__equipment,
  &__diag,
  &__sensor {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  &__equipment {
    flex: 1 1 auto;
  }
}
</style>
