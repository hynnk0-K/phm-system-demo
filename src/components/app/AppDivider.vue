<template>
  <span
    class="app-divider"
    :class="`app-divider--${direction}`"
    :style="dividerStyle"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    direction?: 'horizontal' | 'vertical'
    color?: string
    width?: string | number
    height?: string | number
  }>(),
  {
    direction: 'horizontal',
    color: 'var(--color-neutral-gray-300)',
    width: undefined,
    height: undefined,
  },
)

function toCssSize(size: string | number | undefined) {
  if (size === undefined) {
    return undefined
  }

  if (typeof size === 'number') {
    return `${size}px`
  }

  const trimmed = size.trim()
  if (/^\d+$/.test(trimmed)) {
    return `${trimmed}px`
  }

  return trimmed
}

const dividerStyle = computed(() => ({
  backgroundColor: props.color,
  width: toCssSize(props.width) ?? (props.direction === 'vertical' ? '1px' : '100%'),
  height: toCssSize(props.height) ?? (props.direction === 'vertical' ? '100%' : '1px'),
}))
</script>

<style scoped lang="scss">
.app-divider {
  display: block;
  flex-shrink: 0;
}
</style>
