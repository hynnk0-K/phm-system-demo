<template>
  <label
    class="form-field"
    :class="[`form-field--align-${align}`, { 'form-field--full': full }]"
    :style="{ '--form-field-label-width': `${labelWidth}px` }"
  >
    <Typography
      class="form-field__label"
      as="span"
      variant="body-md-m"
      color="var(--color-neutral-gray-700)"
      line-height="16px"
    >
      {{ label }}
      <!-- <span v-if="required" class="form-field__required" aria-hidden="true">*</span> -->
    </Typography>
    <slot />
  </label>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'

withDefaults(
  defineProps<{
    label: string
    full?: boolean
    labelWidth?: number
    align?: 'start' | 'center'
    required?: boolean
  }>(),
  {
    full: false,
    labelWidth: 68,
    align: 'start',
    required: false,
  },
)
</script>

<style scoped lang="scss">
.form-field {
  display: flex;
  flex: 1 1 0;
  gap: 16px;
  min-width: 0;

  &--align-start {
    align-items: flex-start;
  }

  &--align-center {
    align-items: center;
  }

  &--full {
    flex: none;
    width: 100%;
  }

  &__label {
    display: inline-flex;
    flex: 0 0 var(--form-field-label-width);
    align-items: center;
    min-height: 30px;
  }

  &__required {
    margin-left: 2px;
    color: var(--color-system-red-500);
  }
}
</style>
