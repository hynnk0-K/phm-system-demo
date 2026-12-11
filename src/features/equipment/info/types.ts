import type { HealthStatus } from '@/constants/healthStatus'

export type EquipmentInfoFilterKey = 'shop' | 'mainLine' | 'subLine' | 'station'

/** 설비 목록 테이블 한 행 */
export interface EquipmentListRow {
  id: number
  mainlineName: string
  sublineName: string
  stationName: string
  unitName: string
  equipmentName: string
  description: string
  equipmentNo: string
  equipmentCode: string
  erpAcquisitionDate: string
  erpAcquisitionAmt: string
  erpCurrencyCd: string
  equipmentStatus: HealthStatus
  manual: boolean
  image: boolean
}

/** BOM/자재 목록 테이블 한 행 */
export interface BomMaterialRow {
  id: number
  equipmentNo: string
  itemName: string
  itemNo: string
  spec: string
  categoryCode: string
  categoryName: string
  categoryDescription: string
  quantity: number
  unit: string
  plant: string
  plantName: string
  storage: string
  storageName: string
  stock: number
  latestIssueDate: string
}
