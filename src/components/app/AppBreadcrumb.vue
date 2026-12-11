<template>
  <nav class="app-breadcrumb" aria-label="브레드크럼">
    <ol class="app-breadcrumb__list">
      <li
        v-for="(item, index) in items"
        :key="`${item.label}-${index}`"
        class="app-breadcrumb__item"
      >
        <Icon v-if="index > 0" name="chevron_right" size="sm" class="app-breadcrumb__separator" />

        <RouterLink
          v-if="item.to && index < items.length - 1"
          :to="item.to"
          class="app-breadcrumb__link"
        >
          <Typography as="span" variant="label-lg-m" color="var(--color-neutral-gray-600)">
            {{ item.label }}
          </Typography>
        </RouterLink>

        <Typography
          v-else
          as="span"
          :variant="index === items.length - 1 ? 'label-lg-sb' : 'label-lg-m'"
          class="app-breadcrumb__current"
          :color="
            index === items.length - 1
              ? 'var(--color-neutral-gray-900)'
              : 'var(--color-neutral-gray-600)'
          "
          :aria-current="index === items.length - 1 ? 'page' : undefined"
        >
          {{ item.label }}
        </Typography>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { RouterLink } from 'vue-router'

import Icon from './Icon.vue'
import Typography from './Typography.vue'

export type AppBreadcrumbItem = {
  label: string
  to?: RouteLocationRaw
}

defineProps<{
  items: AppBreadcrumbItem[]
}>()
</script>

<style scoped lang="scss">
.app-breadcrumb {
  display: flex;
  flex-direction: row;
  align-items: center;
  min-height: 32px;
  min-width: 0;

  &__list {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    padding: 0 10px;
    list-style: none;
  }

  &__item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    color: var(--color-neutral-gray-900);
  }

  &__separator {
    color: var(--color-neutral-gray-500);
  }

  &__link,
  &__current {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    white-space: nowrap;
  }

  &__link {
    color: var(--color-neutral-gray-700);
  }
}
</style>
