<template>
  <section class="my-page-section">
    <button
      type="button"
      class="my-page-section__title"
      :class="{ 'my-page-section__title--open': isOpen }"
      :aria-expanded="isOpen"
      @click="toggle"
    >
      <span class="my-page-section__title-text">
        <Icon :name="icon" :size="16" color="var(--color-neutral-gray-500)" />
        <Typography as="span" variant="label-lg-sb" color="var(--color-neutral-gray-800)">
          {{ title }}
        </Typography>
      </span>
      <Icon
        name="keyboard_arrow_down"
        :size="16"
        color="var(--color-neutral-gray-900)"
        class="my-page-section__arrow"
        :class="{ 'my-page-section__arrow--open': isOpen }"
      />
    </button>

    <AppCollapseTransition :visible="isOpen" class="my-page-section__body">
      <slot />
    </AppCollapseTransition>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { AppCollapseTransition, Icon, Typography } from '@/components/app'

const props = withDefaults(
  defineProps<{
    title: string
    icon: string
    defaultOpen?: boolean
  }>(),
  {
    defaultOpen: true,
  },
)

const isOpen = ref(props.defaultOpen)

function toggle(): void {
  isOpen.value = !isOpen.value
}
</script>

<style scoped lang="scss">
.my-page-section {
  overflow: hidden;
  border: 1px solid var(--color-neutral-gray-200);
  border-radius: 8px;

  &__title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 42px;
    padding: 12px 16px;
    background-color: var(--color-neutral-white);
    border: 0;
    cursor: pointer;

    &--open {
      border-bottom: 1px solid var(--color-neutral-gray-200);
    }
  }

  &__title-text {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px;
  }

  &__arrow {
    transition: transform 0.18s ease;

    &--open {
      transform: rotate(180deg);
    }
  }
}
</style>
