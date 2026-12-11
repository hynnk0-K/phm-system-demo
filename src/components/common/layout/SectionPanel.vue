<template>
  <section class="section-panel" :class="`section-panel--background-${background}`">
    <div class="section-panel__header">
      <slot name="header">
        <div class="section-panel__title-group">
          <Typography as="h3" variant="label-md-m" class="section-panel__title">
            {{ title }}
          </Typography>
        </div>
        <div v-if="$slots.headerRight" class="section-panel__header-right">
          <slot name="headerRight" />
        </div>
      </slot>
    </div>
    <div class="section-panel__body">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'

type SectionPanelBackground = 'white' | 'muted'

withDefaults(
  defineProps<{
    title?: string
    background?: SectionPanelBackground
  }>(),
  {
    title: undefined,
    background: 'white',
  },
)
</script>

<style scoped lang="scss">
.section-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--color-neutral-white);
  border: 1px solid var(--color-neutral-gray-300);
  border-radius: 8px;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 34px;
    padding: 6px 16px;
    border-bottom: 1px solid var(--color-neutral-gray-300);
    background-color: var(--color-primary-100);
  }

  &__title-group {
    display: flex;
    align-items: center;
    min-width: 0;
  }

  &__title {
    color: var(--color-neutral-gray-700);
  }

  &__header-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
  }

  &__body {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  &--background-muted {
    background-color: var(--color-secondary-navy-200);

    .section-panel__body {
      background-color: var(--color-secondary-navy-200);
    }
  }
}
</style>
