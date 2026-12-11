import type { HealthStatus } from '@/constants/healthStatus'

// 도면 이미지 위에 절대배치되는 마커.
// 좌표/크기는 이미지 기준 백분율(%)이다. (map_area.area_position_x 등)
export interface MapMarkerItem {
  id: string
  name: string
  count?: number
  x: number
  y: number
  width?: number
  height?: number
  status?: HealthStatus
  linkId?: number
}
