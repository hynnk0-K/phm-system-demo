import type { SearchFilterField } from '@/composables/useSearchFilter'

import type { MultiDataFilterKey } from './types'

// 다중조회는 설비를 필터로 고르지 않는다. 조회 결과 트리(진단타입 > 설비 > 데이터)에서 체크한다.
export const MULTI_DATA_FILTER_FIELDS: SearchFilterField<MultiDataFilterKey>[] = [
  { key: 'shop', label: '샵' },
  { key: 'mainLine', label: '메인라인' },
  { key: 'subLine', label: '설비' },
  { key: 'station', label: '호기' },
  { key: 'diagnosisType', label: '진단타입' },
  { key: 'dataType', label: '데이터타입' },
  { key: 'alarmLevel', label: '알람레벨' },
  { key: 'periodStart', label: '기간 시작' },
  { key: 'periodEnd', label: '기간 종료' },
]

// 상위 변경 시 하위 자동 초기화: 노드 체인 + 진단타입>데이터타입 체인
export const MULTI_DATA_FILTER_CASCADE: MultiDataFilterKey[][] = [
  ['shop', 'mainLine', 'subLine', 'station'],
  ['diagnosisType', 'dataType'],
]

// 목록(트리) 조회에 실제로 쓰이는 필터. 기간은 차트 조회에만 쓰여 여기 없다.
export const TREE_FILTER_KEYS: MultiDataFilterKey[] = [
  'shop',
  'mainLine',
  'subLine',
  'station',
  'diagnosisType',
  'dataType',
  'alarmLevel',
]

// 한 번에 차트로 그릴 수 있는 데이터(태그) 수
export const MAX_SELECTION = 4
