<template>
  <!-- 즐겨찾기 + 브레드크럼 바 -->
  <ContentSurface as="section" class="page-header__nav">
    <div class="page-header__nav-main">
      <button
        v-if="showFavorite"
        type="button"
        class="page-header__favorite"
        :aria-pressed="favorite"
        :aria-label="favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'"
        @click="emit('toggle-favorite')"
      >
        <Icon name="star" size="sm" :filled="favorite" />
      </button>
      <AppBreadcrumb class="page-header__breadcrumb" :items="breadcrumbItems" />
    </div>
  </ContentSurface>

  <!-- 필터 영역 -->
  <ContentSurface v-if="hasContent" as="section" class="page-header__panel">
    <div class="page-header__panel-top">
      <Typography as="h2" variant="label-lg-sb" class="page-header__title" ellipsis>
        {{ title }}
      </Typography>

      <div v-if="$slots.actions || showToggle" class="page-header__actions">
        <slot name="actions" />

        <button
          v-if="showToggle"
          type="button"
          class="page-header__toggle"
          :aria-expanded="contentVisible"
          @click="toggleExpanded"
        >
          <Typography as="span" variant="label-md-sb" color="var(--color-neutral-gray-500)">
            {{ contentVisible ? collapseLabel : expandLabel }}
          </Typography>
          <Icon :name="contentVisible ? 'expand_less' : 'expand_more'" :size="16" />
        </button>
      </div>
    </div>

    <div class="page-header__collapse" :class="{ 'page-header__collapse--open': contentVisible }">
      <div class="page-header__body">
        <div class="page-header__content">
          <slot />
        </div>
      </div>
    </div>
  </ContentSurface>
</template>

<script setup lang="ts">
import { computed, onMounted, useSlots } from 'vue'

import { AppBreadcrumb, Icon, Typography } from '@/components/app'
import type { AppBreadcrumbItem } from '@/components/app/AppBreadcrumb.vue'
import { useRouteNavigationLabels } from '@/composables/useRouteNavigationLabels'

import ContentSurface from './ContentSurface.vue'

const slots = useSlots()
const { getRouteBreadcrumbItems, loadRouteNavigationData } = useRouteNavigationLabels()

const props = withDefaults(
  defineProps<{
    items?: AppBreadcrumbItem[]
    favorite?: boolean
    showFavorite?: boolean
    expanded?: boolean
    collapsible?: boolean
    hasContent?: boolean
    collapseLabel?: string
    expandLabel?: string
  }>(),
  {
    items: undefined,
    favorite: false,
    showFavorite: false,
    expanded: true,
    collapsible: true,
    hasContent: undefined,
    collapseLabel: '필터 숨기기',
    expandLabel: '필터 보이기',
  },
)

const emit = defineEmits<{
  (event: 'update:expanded', value: boolean): void
  (event: 'toggle-favorite'): void
}>()

const hasContent = computed(() => props.hasContent ?? Boolean(slots.default))
const showToggle = computed(() => props.collapsible && hasContent.value)
const contentVisible = computed(() => hasContent.value && (!props.collapsible || props.expanded))
const routeBreadcrumbItems = computed<AppBreadcrumbItem[]>(getRouteBreadcrumbItems)
const breadcrumbItems = computed(() => props.items ?? routeBreadcrumbItems.value)
// 필터 패널 타이틀은 현재 메뉴명을 사용한다.
const title = computed(() => breadcrumbItems.value.at(-1)?.label ?? '')

function toggleExpanded(): void {
  emit('update:expanded', !props.expanded)
}

onMounted(loadRouteNavigationData)
</script>

<style scoped lang="scss">
.page-header {
  // 즐겨찾기 + 브레드크럼 바
  &__nav {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
    min-height: 32px;
  }

  &__nav-main {
    display: flex;
    align-items: stretch;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 32px;
  }

  &__favorite {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    align-self: stretch;
    width: 32px;
    padding: 0;
    color: var(--color-secondary-navy-900);
    background-color: transparent;
    border: 0;
    border-right: 1px solid var(--color-border);
    cursor: pointer;
    flex: 0 0 auto;
  }

  &__breadcrumb {
    flex: 1 1 auto;
    min-width: 0;
  }

  &__actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding-right: 4px;
    flex-shrink: 0;
  }

  &__toggle {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    height: 22px;
    padding: 2px 4px 2px 6px;
    color: var(--color-neutral-gray-500);
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-200);
    border-radius: 4px;
    cursor: pointer;
  }

  &__panel {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 8px;
  }

  &__panel-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 32px;
    padding: 0 8px 0 16px;
  }

  &__title {
    flex: 1 1 auto;
    min-width: 0;
    color: var(--color-neutral-gray-900);
  }

  &__collapse {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 180ms ease;

    &--open {
      grid-template-rows: 1fr;
    }
  }

  &__body {
    min-height: 0;
    overflow: hidden;
  }

  &__content {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 16px;
    border-top: 1px solid var(--color-neutral-gray-300);
  }
}
</style>
