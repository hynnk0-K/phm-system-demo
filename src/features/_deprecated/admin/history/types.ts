import type { InjectionKey, Ref } from 'vue'

export type HistoryTabName =
  | 'pm-transfer'
  | 'alarm-off'
  | 'access'
  | 'bulk-edit'
  | 'sensor-change'
  | 'user-audit'
  | 'alarm'
  | 'map-node'
  | 'alarm-confirm'

export interface HistoryTabItem {
  label: string
  name: HistoryTabName
}

// 각 탭이 자기 차례일 때만 PageHeaderContent에 필터를 등록하기 위한 식별자
export const historyActiveTabKey: InjectionKey<Ref<HistoryTabName>> = Symbol('history-active-tab')
