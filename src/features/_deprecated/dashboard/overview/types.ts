export type AlarmStatsViewMode = 'line' | 'bar'

export interface AlarmSummaryItem {
  label: string
  value: number
}

export interface AlarmChartItem {
  label: string
  color: string
  trackColor: string
  currentWidth: string
  previousWidth: string
  previousUnderCurrent?: boolean
}
