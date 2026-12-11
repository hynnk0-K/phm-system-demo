<template>
  <span
    class="app-icon material-symbols-outlined"
    :class="{ 'app-icon--filled': filled }"
    :style="{ fontSize: resolvedSize, color }"
    aria-hidden="true"
  >
    {{ name }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type IconSize = 'sm' | 'md' | 'lg' | number

const props = withDefaults(
  defineProps<{
    name: string
    size?: IconSize
    color?: string
    filled?: boolean
  }>(),
  {
    size: 'md',
    color: 'var(--color-neutral-black)',
    filled: false,
  },
)

const resolvedSize = computed(() => {
  if (typeof props.size === 'number') {
    return `${props.size}px`
  }

  if (props.size === 'sm') {
    return '16px'
  }

  if (props.size === 'lg') {
    return '24px'
  }

  return '20px'
})
</script>

<style scoped lang="scss">
.app-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  user-select: none;
  vertical-align: middle;

  &--filled {
    font-variation-settings:
      'FILL' 1,
      'wght' 400,
      'GRAD' 0,
      'opsz' 24;
  }
}
</style>
