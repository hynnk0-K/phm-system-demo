import type { HealthStatus } from '@/constants/healthStatus'

export type EquipmentOrderHistoryFilterKey =
  | 'shop'
  | 'mainLine'
  | 'subLine'
  | 'station'
  | 'equipmentId'
  | 'diagnosisType'
  | 'dataType'
  | 'stepHistory'
  | 'alarmStatus'
  | 'notificationType'
  | 'notificationCategory'
  | 'notificationDateStart'
  | 'notificationDateEnd'
  | 'notificationStatus'
  | 'orderStatus'
export interface EquipmentOrderHistoryRow {
  id: number
  alarmId?: number
  alarmIssuedAt?: string // 알람 발생 일시(노티 상세 다이얼로그로 전달)
  reqStatus: string // 상태(IF_RESULT)
  notiType: string // 통지유형(PM_NOTI_TYPE)
  notiCategory: string // 통지범주(NOTIFICATION_CATEGORY)
  notiNumber: string // 통지번호
  orderNumber: string // PM 오더번호 (오더 상세 조회 키)
  notiText: string // 통지내역
  requestedAt?: string // 통지일(요청 시각, 원본 ISO)
  requesterEmpNo: string // 요청자
  priority: string // 우선순위(코드)
  functionLocation: string // 기능위치(코드)
  workCenterName: string // 작업장(명)
  plantName: string // 계획플랜트(명)
  maintenanceType: string // 보수유형(명)
  workType: string // 작업유형(코드)
  alarmCount: number // 알람건수
  alarmLevel: HealthStatus // 알람상태(정규화된 HealthStatus)
  accumulatedMinutes?: number // 누적시간(분, 원본)
  phase: string // 통지상태(PM_PHASE)
  orderStatus: string // 오더상태(PM_ORDER_TYPE)
  isFile: boolean // 첨부파일 존재 여부
  verdictCode: string // 알람판별(판정 코드, 빈 값이면 미판정)
  hasDiagReport: boolean // 진단보고서 존재 여부
  diagReportName: string // 진단보고서 제목(파일명, 없으면 빈 값)
}

// 노티/오더 상세 다이얼로그의 key-value 한 항목
export interface SapDetailItem {
  label: string
  value: string
}
