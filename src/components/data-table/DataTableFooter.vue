<template>
  <div class="data-table-footer">
    <AppSelect
      class="data-table-footer__size-select"
      size="sm"
      :disabled="disabled"
      :model-value="pageSize"
      :options="pageSizeSelectOptions"
      :teleported="false"
      :width="72"
      @update:model-value="handlePageSizeChange"
    />

    <AppPagination
      class="data-table-footer__pagination"
      :page="page"
      :page-size="pageSize"
      :total="total"
      :disabled="disabled"
      @update:page="(value: number) => emit('update:page', value)"
    />

    <div class="data-table-footer__total">
      <Typography variant="label-sm-r">총</Typography>
      <Typography variant="label-sm-b">{{ total.toLocaleString() }}</Typography>
      <Typography variant="label-sm-r">건</Typography>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppPagination, AppSelect } from '@/components/app'
import { Typography } from '@/components/app'

import { DEFAULT_PAGE_SIZE_OPTIONS } from './types'

interface DataTableFooterProps {
  page: number
  pageSize: number
  total: number
  pageSizeOptions?: number[]
  disabled?: boolean
}

const props = withDefaults(defineProps<DataTableFooterProps>(), {
  pageSizeOptions: () => DEFAULT_PAGE_SIZE_OPTIONS,
  disabled: false,
})

const emit = defineEmits<{
  'update:page': [page: number]
  'update:page-size': [pageSize: number]
}>()

const pageSizeSelectOptions = computed(() =>
  props.pageSizeOptions.map((option) => ({
    label: `${option}`,
    value: option,
  })),
)

function handlePageSizeChange(value: string | number | undefined): void {
  if (typeof value !== 'number' || value === props.pageSize) {
    return
  }

  emit('update:page-size', value)
}
</script>

<style scoped lang="scss">
.data-table-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  min-height: 40px;
  padding: 4px 16px;

  &__size-select {
    flex-shrink: 0;
  }

  &__pagination {
    flex: 1 1 auto;
  }

  &__total {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    min-width: 100px;
    color: var(--color-neutral-black);
    white-space: nowrap;
  }
}
</style>
