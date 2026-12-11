<template>
  <label :class="checkboxClassName">
    <span class="app-checkbox__box">
      <input
        ref="inputRef"
        class="app-checkbox__input"
        type="checkbox"
        :checked="modelValue"
        :disabled="disabled"
        :aria-label="resolvedAriaLabel"
        :aria-checked="ariaChecked"
        @change="handleChange"
      />
      <span class="app-checkbox__control" aria-hidden="true" />
    </span>

    <Typography v-if="label" as="span" :variant="labelVariant" :color="labelColor">
      {{ label }}
    </Typography>
    <Typography
      v-else-if="$slots.default"
      as="span"
      :variant="labelVariant"
      :color="labelColor"
      line-height="1"
    >
      <slot />
    </Typography>
  </label>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'

import Typography from './Typography.vue'

type AppCheckboxSize = 'sm' | 'md'
type AppCheckboxLabelVariant = 'label-lg-m' | 'body-lg-m'

interface AppCheckboxProps {
  modelValue?: boolean
  indeterminate?: boolean
  disabled?: boolean
  size?: AppCheckboxSize
  label?: string
  ariaLabel?: string
}

const props = withDefaults(defineProps<AppCheckboxProps>(), {
  modelValue: false,
  indeterminate: false,
  disabled: false,
  size: 'sm',
  label: undefined,
  ariaLabel: undefined,
})

const emit = defineEmits<{
  'update:modelValue': [checked: boolean]
  change: [checked: boolean]
}>()

const inputRef = ref<HTMLInputElement | null>(null)

const checkboxClassName = computed(() => [
  'app-checkbox',
  `app-checkbox--${props.size}`,
  {
    'app-checkbox--checked': props.modelValue,
    'app-checkbox--indeterminate': props.indeterminate,
    'app-checkbox--disabled': props.disabled,
  },
])

const labelVariant = computed<AppCheckboxLabelVariant>(() =>
  props.size === 'md' ? 'body-lg-m' : 'label-lg-m',
)

const labelColor = computed(() =>
  props.disabled ? 'var(--color-neutral-gray-300)' : 'var(--color-neutral-gray-700)',
)

const resolvedAriaLabel = computed(() => props.ariaLabel ?? props.label)
const ariaChecked = computed<'true' | 'false' | 'mixed'>(() => {
  if (props.indeterminate) {
    return 'mixed'
  }

  return props.modelValue ? 'true' : 'false'
})

watchEffect(() => {
  if (inputRef.value) {
    inputRef.value.indeterminate = props.indeterminate
  }
})

function handleChange(event: Event): void {
  if (!(event.target instanceof HTMLInputElement)) {
    return
  }

  emit('update:modelValue', event.target.checked)
  emit('change', event.target.checked)
}
</script>

<style scoped lang="scss">
.app-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  color: var(--color-neutral-gray-700);
  cursor: pointer;
  user-select: none;

  &--disabled {
    cursor: not-allowed;
  }

  &__box {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__input {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }

  &__control {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    overflow: hidden;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-400);
    border-radius: 4px;
  }

  &__control::after {
    position: absolute;
    display: none;
    content: '';
    border: solid var(--color-neutral-white);
    transform: rotate(45deg);
  }

  &__control::before {
    position: absolute;
    display: none;
    content: '';
    background-color: var(--color-neutral-white);
    border-radius: 999px;
  }

  &--checked,
  &--indeterminate {
    .app-checkbox__control {
      background-color: var(--color-primary-500);
      border-color: var(--color-primary-500);
    }
  }

  &--checked {
    .app-checkbox__control::after {
      display: block;
    }
  }

  &--indeterminate {
    .app-checkbox__control::before {
      display: block;
    }
  }

  &--disabled {
    .app-checkbox__control {
      background-color: var(--color-neutral-white);
      border-color: var(--color-neutral-gray-300);
    }

    &.app-checkbox--checked,
    &.app-checkbox--indeterminate {
      .app-checkbox__control {
        background-color: var(--color-neutral-gray-300);
        border-color: var(--color-neutral-gray-300);
      }
    }
  }
}

.app-checkbox--sm {
  .app-checkbox__box {
    width: 24px;
    height: 24px;
    padding: 4px;
  }

  .app-checkbox__control {
    width: 16px;
    height: 16px;
  }

  .app-checkbox__control::after {
    top: 2px;
    left: 5px;
    width: 4px;
    height: 8px;
    border-width: 0 1px 1px 0;
  }

  .app-checkbox__control::before {
    top: 6px;
    left: 3px;
    right: 3px;
    height: 2px;
  }
}

.app-checkbox--md {
  .app-checkbox__box,
  .app-checkbox__control {
    width: 24px;
    height: 24px;
  }

  .app-checkbox__control::after {
    top: 3px;
    left: 8px;
    width: 6px;
    height: 13px;
    border-width: 0 2px 2px 0;
  }

  .app-checkbox__control::before {
    top: 11px;
    left: 5px;
    right: 5px;
    height: 2px;
  }
}
</style>
