<template>
  <div class="app-pagination" :class="{ 'app-pagination--disabled': disabled }">
    <button
      type="button"
      class="app-pagination__nav-button"
      :disabled="disabled || !canGoPrev"
      aria-label="이전 페이지"
      @click="moveToPage(currentPage - 1)"
    >
      <Icon name="chevron_left" size="sm" />
    </button>

    <template v-for="item in visibleItems" :key="item.key">
      <Typography
        v-if="item.type === 'ellipsis'"
        as="span"
        variant="body-md-b"
        class="app-pagination__ellipsis"
      >
        ...
      </Typography>

      <button
        v-else
        type="button"
        class="app-pagination__page-button"
        :class="{
          'app-pagination__page-button--active': item.value === currentPage,
        }"
        :disabled="disabled"
        :aria-current="item.value === currentPage ? 'page' : undefined"
        :aria-label="`${item.value}페이지`"
        @click="moveToPage(item.value)"
      >
        <Typography
          as="span"
          variant="body-md-b"
          class="app-pagination__page-text"
          :class="{
            'app-pagination__page-text--active': item.value === currentPage,
          }"
        >
          {{ item.value }}
        </Typography>
      </button>
    </template>

    <button
      type="button"
      class="app-pagination__nav-button"
      :disabled="disabled || !canGoNext"
      aria-label="다음 페이지"
      @click="moveToPage(currentPage + 1)"
    >
      <Icon name="chevron_right" size="sm" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import Icon from './Icon.vue'
import Typography from './Typography.vue'

interface AppPaginationProps {
  page: number
  pageSize: number
  total: number
  disabled?: boolean
}

type PaginationItem =
  | {
      key: string
      type: 'page'
      value: number
    }
  | {
      key: string
      type: 'ellipsis'
    }

const props = withDefaults(defineProps<AppPaginationProps>(), {
  disabled: false,
})

const emit = defineEmits<{
  'update:page': [page: number]
}>()

const pageCount = computed(() => {
  if (props.total <= 0) {
    return 1
  }

  return Math.ceil(props.total / props.pageSize)
})

const currentPage = computed(() => clampPage(props.page))
const canGoPrev = computed(() => currentPage.value > 1)
const canGoNext = computed(() => currentPage.value < pageCount.value)

const visibleItems = computed<PaginationItem[]>(() => {
  const lastPage = pageCount.value

  if (lastPage <= 5) {
    return createPageRange(1, lastPage)
  }

  if (currentPage.value <= 3) {
    return [...createPageRange(1, 3), createEllipsisItem('ellipsis-end'), createPageItem(lastPage)]
  }

  if (currentPage.value >= lastPage - 2) {
    return [
      createPageItem(1),
      createEllipsisItem('ellipsis-start'),
      ...createPageRange(lastPage - 2, lastPage),
    ]
  }

  return [
    createPageItem(1),
    createEllipsisItem('ellipsis-start'),
    createPageItem(currentPage.value - 1),
    createPageItem(currentPage.value),
    createPageItem(currentPage.value + 1),
    createEllipsisItem('ellipsis-end'),
    createPageItem(lastPage),
  ]
})

function clampPage(page: number): number {
  return Math.min(Math.max(page, 1), pageCount.value)
}

function createPageItem(page: number): PaginationItem {
  return {
    key: `page-${page}`,
    type: 'page',
    value: page,
  }
}

function createEllipsisItem(key: string): PaginationItem {
  return {
    key,
    type: 'ellipsis',
  }
}

function createPageRange(start: number, end: number): PaginationItem[] {
  return Array.from({ length: end - start + 1 }, (_, index) => createPageItem(start + index))
}

function moveToPage(nextPage: number): void {
  const resolvedPage = clampPage(nextPage)

  if (resolvedPage === currentPage.value) {
    return
  }

  emit('update:page', resolvedPage)
}
</script>

<style scoped lang="scss">
.app-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  padding: 6px 8px;

  &--disabled {
    opacity: 0.6;
  }

  &__nav-button,
  &__page-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border: none;
    background: var(--color-neutral-white);
    border-radius: 4px;
    color: var(--color-neutral-gray-600);
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      color 0.15s ease;

    &:disabled {
      cursor: not-allowed;
    }

    &:not(:disabled):hover {
      background: var(--color-neutral-gray-150);
    }
  }

  &__nav-button {
    width: 20px;
    height: 20px;
    padding: 0;

    &:disabled {
      color: var(--color-neutral-gray-300);
      background: var(--color-neutral-white);
    }
  }

  &__page-button {
    min-width: 20px;
    height: 20px;
    padding: 0 6px;

    &--active {
      background: var(--color-primary-100);
    }
  }

  &__page-text,
  &__ellipsis {
    color: var(--color-neutral-gray-600);
    line-height: 18px;
  }

  &__page-text--active {
    color: var(--color-primary-500);
  }

  &__ellipsis {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    text-align: center;
  }
}
</style>
