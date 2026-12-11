export type PlcBackupFilterKey = 'plcId' | 'location' | 'equipment'

export interface PlcBackupFilters {
  plcId: string
  location: string
  equipment: string
}
