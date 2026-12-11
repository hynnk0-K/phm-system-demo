<template>
  <button
    class="app-dropdown-item"
    :class="{
      'app-dropdown-item--highlighted': highlighted,
      'app-dropdown-item--disabled': disabled,
      'app-dropdown-item--checkbox': checkbox,
    }"
    :disabled="disabled"
    type="button"
  >
    <span
      v-if="checkbox"
      class="app-dropdown-item__checkbox"
      :class="{ 'app-dropdown-item__checkbox--checked': checked }"
      aria-hidden="true"
    >
      <Icon v-if="checked" name="check" :size="14" color="var(--color-neutral-white)" />
    </span>

    <Typography :variant="highlighted ? 'label-lg-b' : 'label-lg-m'" line-height="20px" ellipsis>
      <slot />
    </Typography>
  </button>
</template>

<script setup lang="ts">
import Icon from './Icon.vue'
import Typography from './Typography.vue'

withDefaults(
  defineProps<{
    checkbox?: boolean
    checked?: boolean
    disabled?: boolean
    highlighted?: boolean
  }>(),
  {
    checkbox: false,
    checked: false,
    disabled: false,
    highlighted: false,
  },
)
</script>

<style scoped lang="scss">
.app-dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 28px;
  min-width: 0;
  padding: 0 8px;
  background: transparent;
  border: 0;
  border-radius: 8px;
  color: var(--color-neutral-gray-800);
  cursor: pointer;
  text-align: left;

  &:not(&--disabled):not(&--highlighted):hover,
  &:not(&--disabled):not(&--highlighted):focus {
    background-color: var(--color-neutral-gray-150);
  }

  &--highlighted {
    background-color: var(--color-primary-100);
  }

  &--disabled {
    color: var(--color-neutral-gray-300);
    cursor: not-allowed;
  }

  &--checkbox {
    padding: 4px 8px;
    color: var(--color-neutral-black);
  }

  &__checkbox {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-400);
    border-radius: 4px;

    &--checked {
      background-color: var(--color-primary-500);
      border-color: var(--color-primary-500);
    }
  }
}
</style>
