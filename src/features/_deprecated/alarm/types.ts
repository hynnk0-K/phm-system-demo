import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'

/** 알람 등급 (구분 컬럼 / 배지) */
export type AlarmLevel = 'alert' | 'warning'

/** 기간 조회 단위 (일별·주별·월별) */
export type AlarmPeriodType = 'daily' | 'weekly' | 'monthly'

/** 셀렉트 필터 키 (설비·공정 검색) — useSearchFilter 연동 */
export type AlarmFilterKey = 'equipmentScope' | 'processScope'

/** 조회 버튼을 눌렀을 때 확정되는 알람 검색 조건 */
export interface AlarmListSearchParams {
  periodType: AlarmPeriodType
  period: AppDateRangeValue
  equipmentScope: string
  processScope: string
}

/** 전체 알람 목록 한 행 */
export interface AlarmRow {
  id: number
  occurredAt: string
  mainLine: string
  subLine: string
  equipmentName: string
  equipmentNumber: string
  item: string
  baseValue: string
  stateValue: string
  level: AlarmLevel
  confirmed: boolean
  pmSent: boolean
}
