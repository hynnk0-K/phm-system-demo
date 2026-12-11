<template>
  <ContentSection class="history-list-panel">
    <template #header>
      <div class="history-list-panel__header">
        <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)">
          {{ title }}
        </Typography>
        <FilterChips
          v-if="filterChips && filterChips.length > 0"
          :chips="filterChips"
          @remove="emit('remove-filter', $event)"
        />
      </div>
    </template>

    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      :get-row-id="(row) => row.id"
    >
      <template v-for="(_, slotName) in $slots" :key="slotName" #[slotName]="slotData">
        <slot :name="slotName" v-bind="slotData ?? {}" />
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts" generic="TRow extends { id: number | string }">
import { Typography } from '@/components/app'
import { FilterChips } from '@/components/common/filter'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import type { SearchFilterChip } from '@/composables/useSearchFilter'

// 호출부에서 items(정적 mock 또는 computed) 혹은 fetcher(API) 둘 중 하나를 넘긴다.
const props = withDefaults(
  defineProps<{
    title: string
    columns: AppTableColumn<TRow>[]
    items?: TRow[]
    fetcher?: (params: {
      page: number
      pageSize: number
    }) => Promise<{ data: TRow[]; total: number } | undefined>
    filterChips?: SearchFilterChip[]
    // 상위 useSearchFilter 검색 신호로 재조회할지 — 페이지 필터가 데이터에 영향이 없으면 false
    refreshOnSearch?: boolean
  }>(),
  {
    items: undefined,
    fetcher: undefined,
    filterChips: undefined,
    refreshOnSearch: true,
  },
)

const emit = defineEmits<{
  'remove-filter': [key: string]
}>()

const { rows, total, loading, page, pageSize } = useAppTableData<TRow>(
  async ({ page: currentPage, pageSize: currentPageSize }) => {
    if (props.fetcher) {
      return await props.fetcher({ page: currentPage, pageSize: currentPageSize })
    }
    const items = props.items ?? []
    const start = (currentPage - 1) * currentPageSize
    return {
      data: items.slice(start, start + currentPageSize),
      total: items.length,
    }
  },
  { refreshOnSearch: props.refreshOnSearch },
)
</script>

<style scoped lang="scss">
.history-list-panel {
  flex: 1 1 auto;
  min-height: 0;
  gap: 0;

  &__header {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    height: 32px;
    padding-bottom: 16px;

    > .typography {
      flex-shrink: 0;
    }
  }
}
</style>
