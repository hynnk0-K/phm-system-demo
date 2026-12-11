import type { SearchFilterField } from '@/composables/useSearchFilter'

import type { EquipmentDataFilterKey } from './types'

// 설비 데이터 조회 / 설비 상태 데이터 조회가 공유하는 필터 필드. (defaults/onSearch만 화면별로 다름)
export const EQUIPMENT_DATA_FILTER_FIELDS: SearchFilterField<EquipmentDataFilterKey>[] = [
  { key: 'shop', label: '샵' },
  { key: 'mainLine', label: '메인라인' },
  { key: 'subLine', label: '설비' },
  { key: 'station', label: '호기' },
  { key: 'unit', label: '유닛' },
  { key: 'equipmentId', label: '설비명' },
  { key: 'diagnosisType', label: '진단타입' },
  { key: 'dataType', label: '데이터타입' },
  { key: 'alarmLevel', label: '알람레벨' },
  { key: 'periodStart', label: '기간 시작' },
  { key: 'periodEnd', label: '기간 종료' },
]

// 상위 변경 시 하위 자동 초기화: 노드 체인 + 진단타입>데이터타입 체인
export const EQUIPMENT_DATA_FILTER_CASCADE: EquipmentDataFilterKey[][] = [
  ['shop', 'mainLine', 'subLine', 'station', 'unit', 'equipmentId'],
  ['diagnosisType', 'dataType'],
]
