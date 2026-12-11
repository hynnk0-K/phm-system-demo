export interface SystemConnectionFilters {
  systemName: string
  systemId: string
  systemType: string
}

export type SystemConnectionFilterKey = keyof SystemConnectionFilters

export type SystemConnectionTabName = 'equipment-vibration' | 'plc-backup'

export interface SystemConnectionTabItem {
  label: string
  name: SystemConnectionTabName
  category: string
}

export interface SystemConnectionSettingsForm {
  category: string
  systemName: string
  systemId: string
  databaseName: string
  databaseType: string
  databaseProtocol: string
  ip: string
  port: string
  databaseUserId: string
  databasePassword: string
  query: string
  collectionCycle: string
}
