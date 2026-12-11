import type { HealthStatus } from '@/constants/healthStatus'

export type EquipmentAlarmHistoryFilterKey =
  | 'shop'
  | 'mainLine'
  | 'subLine'
  | 'station'
  | 'unit'
  | 'diagnosisType'
  | 'dataType'
  | 'equipmentId'
  | 'alarmStatus'
  | 'confirmStatus'
  | 'pmSendStatus'
  | 'periodType'
  | 'periodStart'
  | 'periodEnd'

// 필드명은 백엔드 AlarmResponse와 1:1로 맞춘다. 컬럼 표시 라벨(한글 헤더)은 별개.
export interface EquipmentAlarmHistoryRow {
  id: number
  equipmentId?: number
  // 알람이 발생한 센서 ID. '데이터' 링크 → 데이터 화면에서 해당 행 자동 선택용
  sensorId?: number
  issuedAt: string
  shopName: string
  mainLineName: string
  subLineName: string
  stationName: string
  // 노드 ID: '데이터' 링크 → 데이터 화면 필터 prefill용
  shopNodeId?: number
  mainLineNodeId?: number
  subLineNodeId?: number
  stationNodeId?: number
  diagTypeCode: string
  // 설비명: equipmentNameKo/En을 로케일로 합친 단일 표시값(단일 백엔드 필드 없음)
  equipmentName: string
  equipmentNo: string
  dataTypeCode: string
  // 데이터(센서명): sensorNameKo/En을 로케일로 합친 단일 표시값
  sensorName: string
  // 임계값: 백엔드 alert=주의기준, warning=경고기준 (헤더 라벨 매칭)
  thresholdAlertMax: string
  thresholdWarningMax: string
  targetValue: string
  alarmLevel: HealthStatus
  isConfirmed: boolean
  confirmedAt: string
  confirmedByName: string
  // PM 전송 상태(PM_SENT_TYPE 코드: SENT/DONE/MODIFIED)
  alarmSentStatus: string
  // ERP 통지번호(QMNUM). 수정 시 단건조회 prefill에 사용
  notiNumber: string
}
