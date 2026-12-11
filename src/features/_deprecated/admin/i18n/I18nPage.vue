<template>
  <div class="i18n-page">
    <PageHeaderContent>
      <I18nFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
    </PageHeaderContent>

    <I18nTable
      class="i18n-page__table"
      :applied-filters="appliedFilters"
      :filter-chips="activeFilterChips"
      @remove-filter="removeFilter"
    />
  </div>
</template>

<script setup lang="ts">
// TODO(공통표준 이관): 조회 재조회는 이미 검색 신호 표준 적용됨(refreshOnSearch).
//   저장은 아직 옛 수동 handleSave → 공통 saveCheckedRows/requiredFields/hasFieldError로 이관 필요.
//   단 i18n는 delete가 코드 기준 묶음(deleteI18nMessages) + ko/en 쌍·셀병합 등 도메인 특수라
//   단순 swap 불가 → 별도 설계 후 마지막에 이관. 기준: src/components/data-table/README.md
import { PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'

import I18nFilter, { type I18nFilters } from './components/I18nFilter.vue'
import I18nTable from './components/I18nTable.vue'

type I18nFilterKey = keyof I18nFilters

const { filters, appliedFilters, activeFilterChips, handleSearch, removeFilter, updateFilter } =
  useSearchFilter<I18nFilterKey>({
    fields: [
      { key: 'i18nCode', label: '다국어코드' },
      { key: 'i18nName', label: '다국어명' },
    ],
  })
</script>

<style scoped lang="scss">
.i18n-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;

  &__table {
    flex: 1 1 auto;
    min-height: 0;
  }
}
</style>
