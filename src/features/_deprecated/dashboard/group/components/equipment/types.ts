import type { HealthStatus } from '@/constants/healthStatus'

export interface EquipmentListSensor {
  id: number
  name: string
  diagnosisType: string
  status: HealthStatus
}

export interface EquipmentListItem {
  id: number
  code?: string
  name: string
  status: HealthStatus
  expanded: boolean
  sensors: EquipmentListSensor[]
}

export interface EquipmentProcessGroupData {
  id: number
  name: string
  expanded: boolean
  equipments: EquipmentListItem[]
}
