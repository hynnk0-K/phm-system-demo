import type { HealthStatus } from '@/constants/healthStatus'

export const statusBoardColors: Record<HealthStatus, string> = {
  normal: 'var(--color-system-success-500)',
  warning: 'var(--color-neutral-gray-400)',
  alert: 'var(--color-neutral-gray-500)',
  offline: 'var(--color-neutral-gray-700)',
  init: 'var(--color-primary-500)',
}

export const statusBoardBackgroundColors: Record<HealthStatus, string> = {
  normal: 'var(--color-system-success-100)',
  warning: 'var(--color-neutral-gray-150)',
  alert: 'var(--color-neutral-gray-200)',
  offline: 'var(--color-neutral-gray-300)',
  init: 'var(--color-primary-100)',
}
