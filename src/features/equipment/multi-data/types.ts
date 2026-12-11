export type MultiDataFilterKey =
  | 'shop'
  | 'mainLine'
  | 'subLine'
  | 'station'
  | 'diagnosisType'
  | 'dataType'
  | 'alarmLevel'
  | 'periodStart'
  | 'periodEnd'

/**
 * 좌측 목록에서 체크한 태그(센서) 하나.
 * 차트 카드 / 설비 이미지 / 통지·오더 목록이 모두 이 선택을 기준으로 움직인다.
 */
export interface MultiDataSelection {
  sensorId: number
  sensorName: string
  equipmentId: number
  equipmentName: string
  diagTypeCode: string
  diagTypeName: string
  // SKF 노드 타입. 진동 데이터의 차트 종류(진동/스칼라) 분기 기준이다.
  nodeType?: number
}
