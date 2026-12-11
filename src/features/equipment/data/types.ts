export type EquipmentDataFilterKey =
  | 'shop'
  | 'mainLine'
  | 'subLine'
  | 'station'
  | 'unit'
  | 'equipmentId'
  | 'diagnosisType'
  | 'dataType'
  | 'alarmLevel'
  | 'periodStart'
  | 'periodEnd'

/**
 * 상세(측정 정보/차트) 조회에 필요한 선택 대상 정보.
 * 선택 소스(설비 목록 표 / 설비 도면)와 무관하게 이 형태만 맞으면 상세 영역이 동작한다.
 */
export interface EquipmentDataSelection {
  sensorId: number
  sensorName: string
  diagTypeCode: string
  // 데이터 분석 화면으로 넘길 때 필요하다. (분석 화면이 설비 기준으로 진단타입 트리를 불러온다)
  equipmentId?: number
  stationNodeId?: number
  // VM(진동) 차트 분기 기준. 도면 마커 선택처럼 센서 ID만 아는 경우엔 없어도 된다.
  nodeType?: number
}

// 설비 목록 표의 행. 목록 API가 값을 다 주므로 전부 채워진다.
export interface EquipmentDataRow extends EquipmentDataSelection {
  id: number
  nodeType: number
  shopName: string
  mainlineName: string
  sublineName: string
  stationName: string
  equipmentCode: string
  equipmentName: string
  dataTypeCode: string
  alarmLevel: string
  isAlarmActive: boolean
  alarmCount: number
}

export interface MeasurementInfoRow {
  id: number
  measuredAt: string
  warning: string
  caution: string
  measured: string
  alarmLevel: string
}
