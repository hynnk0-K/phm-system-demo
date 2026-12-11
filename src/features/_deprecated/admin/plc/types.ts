import type { AppTableEditableRow } from '@/components/data-table'

export interface PlcFilters {
  plcId: string
  assetId: string
  systemId: string
}

export type PlcFilterKey = keyof PlcFilters

export interface PlcRow extends AppTableEditableRow {
  plcId: string
  interfaceId?: number
  equipmentDiagId?: number
  assetId: string
  assetName: string
  systemId: string
  systemName: string
  ip: string
}

export interface PlcAssetRow {
  id: number
  assetId: string
  assetName: string
}

export interface PlcSystemRow {
  id: number
  systemId: string
  systemName: string
  ip: string
}
