import type { HealthStatus } from '@/constants/healthStatus'

export interface DrawingMapItem {
  id: string
  name: string
  count?: number
  x: number // 도면 이미지 기준 x 좌표(%)
  y: number // 도면 이미지 기준 y 좌표(%)
  width?: number // 도면 이미지 기준 버튼 너비(%)
  height?: number // 도면 이미지 기준 버튼 높이(%)
  status?: HealthStatus
  linkId?: number
  initialCardX?: number // 도면 이미지 기준 위젯 x 좌표(%)
  initialCardY?: number // 도면 이미지 기준 위젯 y 좌표(%)
}

export interface DrawingStationStat {
  label: string
  value: string
}

export interface DrawingStationMetricSegment {
  value: number
  status: HealthStatus
}

export interface DrawingStationMetric {
  id: string
  name: string
  segments: DrawingStationMetricSegment[]
}

export interface DrawingWidgetDetail {
  id: string
  title: string
  stats: DrawingStationStat[]
  metrics: DrawingStationMetric[]
  initialX: number
  initialY: number
}
