<template>
  <div class="tree-page">
    <PageHeaderContent>
      <TreeFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
    </PageHeaderContent>

    <TreeTable
      class="tree-page__table"
      :applied-filters="appliedFilters"
      :filter-chips="activeFilterChips"
      @remove-filter="removeFilter"
    />
  </div>
</template>

<script setup lang="ts">
import PageHeaderContent from '@/components/common/layout/PageHeaderContent.vue'
import { useSearchFilter } from '@/composables/useSearchFilter'

import TreeFilter, { type TreeFilters } from './components/TreeFilter.vue'
import TreeTable from './components/TreeTable.vue'

type TreeFilterKey = keyof TreeFilters

const { filters, appliedFilters, updateFilter, activeFilterChips, handleSearch, removeFilter } =
  useSearchFilter<TreeFilterKey>({
    fields: [
      { key: 'treeType', label: '트리타입' },
      { key: 'treeCode', label: '트리코드' },
      { key: 'treeName', label: '트리명' },
      { key: 'isUse', label: '사용여부' },
    ],
  })

// TODO: 검색조건 확인
filters.isUse = 'true'
appliedFilters.isUse = 'true'
</script>

<style scoped lang="scss">
.tree-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;

  &__table {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
}
</style>
