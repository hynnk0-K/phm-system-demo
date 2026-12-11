<template>
  <button type="button" class="drawing-map-controls" :class="buttonClass" :style="buttonStyle">
    <Typography variant="label-md-b" :color="labelColor" nowrap>
      {{ item.name }}
    </Typography>
    <Typography v-if="item.count !== undefined" variant="label-md-m" :color="countColor" nowrap>
      {{ item.count }}
    </Typography>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Typography } from '@/components/app'

import type { DrawingMapItem } from './types'

const props = withDefaults(
  defineProps<{
    item: DrawingMapItem
    active?: boolean
  }>(),
  {
    active: false,
  },
)

const buttonStyle = computed(() => ({
  left: `${props.item.x}%`,
  top: `${props.item.y}%`,
  width: props.item.width ? `${props.item.width}%` : undefined,
  height: props.item.height ? `${props.item.height}%` : undefined,
}))

const buttonClass = computed(() => ({
  'drawing-map-controls--active': props.active,
  [`drawing-map-controls--${props.item.status ?? 'normal'}`]: true,
}))

const isAccentStatus = computed(
  () => props.active || props.item.status === 'warning' || props.item.status === 'alert',
)

const labelColor = computed(() =>
  isAccentStatus.value ? 'var(--drawing-map-controls-color)' : 'var(--color-neutral-black)',
)

const countColor = computed(() => 'var(--drawing-map-controls-color)')
</script>

<style scoped lang="scss">
.drawing-map-controls {
  --drawing-map-controls-color: var(--color-system-success-500);
  position: absolute;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  min-height: 24px;
  height: 38px;
  padding: 8px 10px;
  background-color: var(--color-neutral-white);
  border: 1px solid var(--drawing-map-controls-color);
  border-radius: 8px;
  cursor: pointer;

  &--active,
  &--normal.drawing-map-controls--active {
    background-color: var(--color-system-success-100);
  }

  &--warning {
    --drawing-map-controls-color: var(--color-system-warning-500);
    background-color: var(--color-system-warning-100);
  }

  &--alert {
    --drawing-map-controls-color: var(--color-system-red-500);
    background-color: var(--color-system-red-100);
  }

  &--offline {
    --drawing-map-controls-color: var(--color-neutral-gray-700);
    background-color: var(--color-neutral-gray-300);
  }
}
</style>
