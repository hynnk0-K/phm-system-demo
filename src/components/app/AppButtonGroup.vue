<template>
  <div :class="groupClassName" :style="groupStyle" role="group">
    <button
      v-for="item in items"
      :key="String(item.value)"
      type="button"
      class="app-button-group__item"
      :class="{ 'app-button-group__item--active': item.value === modelValue }"
      :aria-pressed="item.value === modelValue"
      :disabled="disabled || item.disabled"
      @click="handleSelect(item)"
    >
      <slot
        name="item"
        :item="item"
        :is-active="item.value === modelValue"
        :text-color="
          item.value === modelValue ? 'var(--color-neutral-white)' : 'var(--color-neutral-black)'
        "
      >
        <Typography
          as="span"
          :variant="
            size === 'sm'
              ? item.value === modelValue
                ? 'body-xs-m'
                : 'body-xs-r'
              : item.value === modelValue
                ? 'body-sm-m'
                : 'body-sm-r'
          "
          :color="
            item.value === modelValue ? 'var(--color-neutral-white)' : 'var(--color-neutral-black)'
          "
          line-height="16px"
          nowrap
        >
          {{ item.label }}
        </Typography>
      </slot>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string | number">
import { computed } from 'vue'

import Typography from './Typography.vue'

type AppButtonGroupSize = 'md' | 'sm'

interface AppButtonGroupItem {
  label: string
  value: T
  disabled?: boolean
}

interface AppButtonGroupProps {
  modelValue: T
  items: AppButtonGroupItem[]
  size?: AppButtonGroupSize
  allowReselect?: boolean
  disabled?: boolean
  fullWidth?: boolean
  width?: number | string
}

const props = withDefaults(defineProps<AppButtonGroupProps>(), {
  size: 'md',
  allowReselect: false,
  disabled: false,
  fullWidth: false,
  width: undefined,
})

const emit = defineEmits<{
  'update:modelValue': [value: T]
  change: [value: T]
}>()

const groupClassName = computed(() => [
  'app-button-group',
  `app-button-group--${props.size}`,
  {
    'app-button-group--disabled': props.disabled,
    'app-button-group--full-width': props.fullWidth,
  },
])

const groupStyle = computed(() => {
  if (props.fullWidth) {
    return undefined
  }

  if (props.width === undefined) {
    return undefined
  }

  return {
    width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  }
})

function handleSelect(item: AppButtonGroupItem): void {
  if (props.disabled || item.disabled) {
    return
  }

  if (!props.allowReselect && item.value === props.modelValue) {
    return
  }

  emit('update:modelValue', item.value)
  emit('change', item.value)
}
</script>

<style scoped lang="scss">
.app-button-group {
  display: inline-flex;
  align-items: stretch;
  overflow: hidden;
  min-width: 0;
  background-color: var(--color-neutral-white);
  border: 1px solid var(--color-neutral-gray-400);
  border-radius: 8px;

  &--full-width {
    display: flex;
    width: 100%;
  }

  &--disabled {
    opacity: 0.5;
  }

  &__item {
    display: inline-flex;
    flex: 1 1 0;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    min-height: 30px;
    padding: 6px 16px;
    background-color: var(--color-neutral-white);
    border: 0;
    border-left: 1px solid var(--color-border);
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      color 0.15s ease;

    &:first-child {
      border-left: 0;
    }

    &:not(:disabled):not(&--active):hover {
      background-color: var(--color-neutral-gray-150);
    }

    &--active {
      background-color: var(--color-primary-500);
    }

    &:disabled {
      cursor: not-allowed;
    }
  }

  &--sm {
    .app-button-group__item {
      min-height: 26px;
      padding: 6px 12px;
    }
  }
}
</style>
