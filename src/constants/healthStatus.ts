// 공통코드 HEALTH_STATUS 와 매칭되는 진단 헬스 상태.
export type HealthStatus = 'normal' | 'warning' | 'alert' | 'offline' | 'init'

export const healthStatusColors: Record<HealthStatus, string> = {
  normal: 'var(--color-system-success-500)',
  warning: 'var(--color-system-warning-500)',
  alert: 'var(--color-system-red-500)',
  offline: 'var(--color-neutral-gray-500)',
  init: 'var(--color-primary-500)',
}

export const healthStatusStrokeColors: Record<HealthStatus, string> = {
  normal: 'var(--color-system-success-100)',
  warning: 'var(--color-system-warning-100)',
  alert: 'var(--color-system-red-100)',
  offline: 'var(--color-neutral-gray-150)',
  init: 'var(--color-primary-100)',
}

export function isHealthStatus(raw: string): raw is HealthStatus {
  return (
    raw === 'normal' || raw === 'warning' || raw === 'alert' || raw === 'offline' || raw === 'init'
  )
}

// 백엔드 status 원본 값을 화면 표시용 HealthStatus 로 정규화한다.
// 알 수 없는 값(undefined, 빈 문자열 등)은 normal 로 처리한다.
export function normalizeHealthStatus(raw?: string): HealthStatus {
  if (raw && isHealthStatus(raw)) return raw
  return 'normal'
}
