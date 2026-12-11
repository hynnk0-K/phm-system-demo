<template>
  <div
    class="app-segmented-tabs"
    :class="[`app-segmented-tabs--${shape}`, { 'app-segmented-tabs--stretch': stretch }]"
    role="tablist"
  >
    <button
      v-for="item in items"
      :key="String(item.value)"
      type="button"
      role="tab"
      class="app-segmented-tabs__item"
      :class="{ 'app-segmented-tabs__item--active': item.value === modelValue }"
      :aria-selected="item.value === modelValue"
      :disabled="item.disabled"
      @click="handleSelect(item)"
    >
      <Typography
        as="span"
        :variant="item.value === modelValue ? 'label-lg-b' : 'label-lg-m'"
        :color="
          item.value === modelValue ? 'var(--color-primary-500)' : 'var(--color-neutral-gray-600)'
        "
      >
        {{ item.label }}
      </Typography>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string | number">
import Typography from './Typography.vue'

type AppSegmentedTabsShape = 'rounded' | 'pill'

interface AppSegmentedTabItem {
  label: string
  value: T
  disabled?: boolean
}

interface AppSegmentedTabsProps {
  modelValue: T
  items: AppSegmentedTabItem[]
  stretch?: boolean
  shape?: AppSegmentedTabsShape
}

withDefaults(defineProps<AppSegmentedTabsProps>(), {
  stretch: false,
  shape: 'rounded',
})

const emit = defineEmits<{
  'update:modelValue': [value: T]
  change: [value: T]
}>()

function handleSelect(item: AppSegmentedTabItem) {
  if (item.disabled) {
    return
  }

  emit('update:modelValue', item.value)
  emit('change', item.value)
}
</script>

<style scoped lang="scss">
.app-segmented-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  &--stretch {
    display: flex;
    width: 100%;
  }

  &--stretch &__item {
    flex: 1 1 0;
    min-width: 0;
  }

  &__item {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 32px;
    padding: 9px 8px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-600);
    cursor: pointer;
    white-space: nowrap;
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease;

    &:not(:disabled):not(.app-segmented-tabs__item--active):hover {
      background-color: var(--color-secondary-navy-300);
    }

    &--active,
    &--active:hover {
      background-color: var(--color-primary-100);
      border-color: var(--color-primary-500);
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
  }

  &--rounded &__item {
    border-radius: 6px;
  }

  &--pill &__item {
    border-radius: 999px;
  }
}
</style>
