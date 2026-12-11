<template>
  <span class="app-badge" :style="badgeStyle">
    <Typography as="span" variant="body-sm-m" :color="textColor" line-height="1">
      <slot>{{ label }}</slot>
    </Typography>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { HealthStatus } from '@/constants/healthStatus'

import Typography from './Typography.vue'

/** 배지 UI 전용. 설비 단계 외 일반 안내 톤(info) 포함 */
type AppBadgeVariant = HealthStatus | 'info'

interface AppBadgeVariantStyle {
  subtleBackground: string
  textColor: string
}

const appBadgeVariantStyles: Record<AppBadgeVariant, AppBadgeVariantStyle> = {
  normal: {
    subtleBackground: 'var(--color-system-success-100)',
    textColor: 'var(--color-system-success-500)',
  },
  warning: {
    subtleBackground: 'var(--color-system-warning-100)',
    textColor: 'var(--color-system-warning-500)',
  },
  alert: {
    subtleBackground: 'var(--color-system-red-100)',
    textColor: 'var(--color-system-red-500)',
  },
  offline: {
    subtleBackground: 'var(--color-neutral-gray-200)',
    textColor: 'var(--color-neutral-gray-700)',
  },
  init: {
    subtleBackground: 'var(--color-primary-100)',
    textColor: 'var(--color-primary-500)',
  },
  info: {
    subtleBackground: 'var(--color-primary-100)',
    textColor: 'var(--color-primary-500)',
  },
}

interface AppBadgeProps {
  label?: string
  variant?: AppBadgeVariant
}

const props = withDefaults(defineProps<AppBadgeProps>(), {
  label: '',
  variant: 'normal',
})

const badgeStyle = computed(() => {
  const variantStyle = appBadgeVariantStyles[props.variant]

  return {
    '--app-badge-background-color': variantStyle.subtleBackground,
  }
})

const textColor = computed(() => appBadgeVariantStyles[props.variant].textColor)
</script>

<style scoped lang="scss">
.app-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 18px;
  padding: 0 6px;
  background-color: var(--app-badge-background-color);
  border-radius: 2px;
  white-space: nowrap;
}
</style>
