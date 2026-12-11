import type { HealthStatus } from '@/constants/healthStatus'

export type AlarmSortTab = 'count' | 'period'
export type AlarmSortDirection = 'asc' | 'desc'
export type PmiAlarmLevel = Extract<HealthStatus, 'warning' | 'alert'>

export interface PmiSelectOption {
  label: string
  value: string
}

// 센서 테이블의 한 행 — 1행 = 1알람 (같은 센서에 알람 여러 건이면 여러 행)
export interface PmiAlarmRow {
  id: number
  name: string
  diagnosisType: string
  status: HealthStatus
  statusLabel: string
}

export interface PmiAlarmEquipment {
  id: number
  name: string
  alarms: PmiAlarmRow[]
}

export interface PmiAlarm {
  id: number
  level: PmiAlarmLevel
  levelLabel: string
  shopName: string
  processName: string
  stationName: string
  shopNodeId?: number
  mainLineNodeId?: number
  subLineNodeId?: number
  oldestIssuedAt?: string
  elapsedText: string
  repeatCount: number
  equipments: PmiAlarmEquipment[]
}
