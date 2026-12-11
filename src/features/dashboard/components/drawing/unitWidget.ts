import type {
  DiagTypeSensorStatusResponse,
  StationUnitsResult,
} from '@/apis/dashboard/dashboardApi'

import type { DrawingStationMetricSegment, DrawingWidgetDetail } from './types'

export function createUnitWidgetRows(
  result: StationUnitsResult,
): NonNullable<DrawingWidgetDetail['units']> {
  return (result.units ?? []).map((unit) => ({
    id: unit.unitNodeId ?? 0,
    name: (unit.equipments ?? [])
      .map((equipment) => equipment.equipmentName)
      .filter(Boolean)
      .join(' · '),
    metrics: [
      {
        id: 'status',
        name: '상태',
        segments: createMetricSegments(unit.diagStatusSTCount ?? {}),
      },
      {
        id: 'predictive',
        name: '예지보전',
        segments: createMetricSegments(unit.diagStatusPDMCount ?? {}),
      },
    ],
  }))
}

function createMetricSegments(item: DiagTypeSensorStatusResponse): DrawingStationMetricSegment[] {
  return [
    { value: item.normalCount ?? 0, status: 'normal' },
    { value: item.warningCount ?? 0, status: 'warning' },
    { value: item.alertCount ?? 0, status: 'alert' },
    { value: item.offlineCount ?? 0, status: 'offline' },
  ]
}
