<template>
  <div class="diag-type-page">
    <PageHeaderContent>
      <DiagTypeFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
    </PageHeaderContent>

    <ContentSurface class="diag-type-page__body">
      <DiagTypeTable
        v-model:selected-diag-id="selectedDiagId"
        v-model:selected-diag-type-code="selectedDiagTypeCode"
        v-model:selected-type-attribute="selectedTypeAttribute"
        class="diag-type-page__main"
        :applied-filters="appliedFilters"
        :filter-chips="activeFilterChips"
        @remove-filter="removeFilter"
      />

      <DiagTypeSensorTable
        class="diag-type-page__side"
        :equipment-diag-id="selectedDiagId"
        :diag-type-code="selectedDiagTypeCode"
        :type-attribute="selectedTypeAttribute"
      />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'

import DiagTypeFilter, { type DiagTypeFilters } from './components/DiagTypeFilter.vue'
import DiagTypeSensorTable from './components/DiagTypeSensorTable.vue'
import DiagTypeTable from './components/DiagTypeTable.vue'

type DiagTypeFilterKey = keyof DiagTypeFilters

const selectedDiagId = ref<number>()
const selectedDiagTypeCode = ref<string>()
const selectedTypeAttribute = ref<string>()

const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<DiagTypeFilterKey>({
    fields: [
      { key: 'stationName', label: '호기명' },
      { key: 'equipmentName', label: '설비명' },
      { key: 'typeCode', label: '진단타입' },
    ],
  })
</script>

<style scoped lang="scss">
.diag-type-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;

  &__body {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px;
  }

  &__main,
  &__side {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
}
</style>
