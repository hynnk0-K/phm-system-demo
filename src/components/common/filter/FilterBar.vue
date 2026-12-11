<template>
  <div class="filter-bar" @keydown.enter="emit('search')">
    <div class="filter-bar__fields">
      <slot />
    </div>

    <div class="filter-bar__action">
      <slot name="actions">
        <AppButton v-if="resettable" size="sm" variant="line" tone="primary" @click="emit('reset')">
          초기화
        </AppButton>
        <AppButton class="filter-bar__search-button" size="sm" @click="emit('search')">
          <span class="filter-bar__search-content">
            조회
            <Icon name="search" :size="16" color="currentColor" />
          </span>
        </AppButton>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AppButton, Icon } from '@/components/app'

withDefaults(
  defineProps<{
    resettable?: boolean
  }>(),
  {
    resettable: true,
  },
)

const emit = defineEmits<{
  search: []
  reset: []
}>()
</script>

<style scoped lang="scss">
.filter-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px 32px;
  width: 100%;

  &__fields {
    display: flex;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 16px 32px;
    min-width: 0;
    flex: 1 1 auto;
  }

  &__action {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    flex-shrink: 0;
  }

  &__search-content {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__search-button.app-button--sm {
    padding-inline: 8px;
  }
}
</style>
