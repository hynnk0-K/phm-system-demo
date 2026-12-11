import type { HealthStatus } from '@/constants/healthStatus'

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
  units?: { id: number; name: string; metrics: DrawingStationMetric[] }[]
  // 누른 도면 버튼의 상태. 초기화(init)면 팝업에 데이터 대신 안내 문구를 보여준다.
  status?: HealthStatus
  initialX: number
  initialY: number
}
