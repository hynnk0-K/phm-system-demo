<template>
  <span :class="chipClassName" :style="chipStyle">
    <Typography as="span" variant="label-md-m" :color="textColor" line-height="1">
      <slot>{{ label }}</slot>
    </Typography>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { HealthStatus } from '@/constants/healthStatus'

import Typography from './Typography.vue'

/** 칩 UI 전용. 설비 단계 외 일반 안내 톤(info) 포함 */
type AppChipVariant = HealthStatus | 'info'

interface AppChipVariantStyle {
  solidBackground: string
  solidBorder: string
  solidText: string
  outlinedBorder: string
  outlinedText: string
}

const appChipVariantStyles: Record<AppChipVariant, AppChipVariantStyle> = {
  normal: {
    solidBackground: 'var(--color-system-success-100)',
    solidBorder: 'var(--color-system-success-500)',
    solidText: 'var(--color-system-success-500)',
    outlinedBorder: '#9de7c3',
    outlinedText: '#9de7c3',
  },
  warning: {
    solidBackground: 'var(--color-system-warning-100)',
    solidBorder: 'var(--color-system-warning-500)',
    solidText: 'var(--color-system-warning-500)',
    outlinedBorder: '#fbe0a4',
    outlinedText: '#fbe0a4',
  },
  alert: {
    solidBackground: 'var(--color-system-red-100)',
    solidBorder: 'var(--color-system-red-500)',
    solidText: 'var(--color-system-red-500)',
    outlinedBorder: 'var(--color-system-red-300)',
    outlinedText: 'var(--color-system-red-300)',
  },
  offline: {
    solidBackground: 'var(--color-neutral-gray-200)',
    solidBorder: 'var(--color-neutral-gray-700)',
    solidText: 'var(--color-neutral-gray-700)',
    outlinedBorder: 'var(--color-neutral-gray-250)',
    outlinedText: 'var(--color-neutral-gray-250)',
  },
  init: {
    solidBackground: 'var(--color-primary-100)',
    solidBorder: 'var(--color-primary-500)',
    solidText: 'var(--color-primary-500)',
    outlinedBorder: 'var(--color-primary-300)',
    outlinedText: 'var(--color-primary-300)',
  },
  info: {
    solidBackground: 'var(--color-primary-100)',
    solidBorder: 'var(--color-primary-500)',
    solidText: 'var(--color-primary-500)',
    outlinedBorder: 'var(--color-primary-300)',
    outlinedText: 'var(--color-primary-300)',
  },
}

interface AppChipProps {
  label?: string
  variant?: AppChipVariant
  active?: boolean
}

const props = withDefaults(defineProps<AppChipProps>(), {
  label: '',
  variant: 'normal',
  active: true,
})

const chipClassName = computed(() => [
  'app-chip',
  `app-chip--${props.variant}`,
  {
    'app-chip--inactive': !props.active,
  },
])

const chipStyle = computed(() => {
  const variantStyle = appChipVariantStyles[props.variant]

  return {
    '--app-chip-background-color': props.active
      ? variantStyle.solidBackground
      : 'var(--color-neutral-white)',
    '--app-chip-border-color': props.active
      ? variantStyle.solidBorder
      : variantStyle.outlinedBorder,
  }
})

const textColor = computed(() => {
  const variantStyle = appChipVariantStyles[props.variant]

  return props.active ? variantStyle.solidText : variantStyle.outlinedText
})
</script>

<style scoped lang="scss">
.app-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 8px;
  background-color: var(--app-chip-background-color);
  border: 1px solid var(--app-chip-border-color);
  border-radius: 16px;
  white-space: nowrap;

  :deep(.typography) {
    display: inline-flex;
    align-items: center;
  }
}
</style>
