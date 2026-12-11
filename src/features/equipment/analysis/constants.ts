import type { SearchFilterField } from '@/composables/useSearchFilter'

import type { AnalysisFilterKey } from './types'

export const ANALYSIS_FILTER_FIELDS: SearchFilterField<AnalysisFilterKey>[] = [
  { key: 'shop', label: '샵' },
  { key: 'mainLine', label: '메인라인' },
  { key: 'subLine', label: '설비' },
  { key: 'station', label: '호기' },
  { key: 'equipmentId', label: '설비명' },
  { key: 'sensorIds', label: '진단타입' },
  { key: 'periodCompare', label: '기간비교' },
  { key: 'periodStart', label: '기간 시작' },
  { key: 'periodEnd', label: '기간 종료' },
  { key: 'comparePeriodStart', label: '비교 기간 시작' },
  { key: 'comparePeriodEnd', label: '비교 기간 종료' },
]

// 상위 노드가 바뀌면 하위 노드를 초기화
export const ANALYSIS_FILTER_CASCADE: AnalysisFilterKey[][] = [
  ['shop', 'mainLine', 'subLine', 'station', 'equipmentId'],
]

// 겹쳐보기 시리즈 색. 차트 라인과 통계표 dot이 같은 색을 쓴다.
// 캔버스에 그려지므로 CSS 변수 대신 토큰의 실제 색상값을 둔다.
export const SERIES_COLORS = [
  '#1c63cd', // primary-500
  '#dc362e', // system-red-500
  '#f6b11b', // system-warning-500
  '#01254a', // secondary-navy-900
  // 최대 8개 선택용 추가 색 (앞 4색과 구분되는 색)
  '#2bb673',
  '#7c4dff',
  '#0aa2c0',
  '#d6409f',
]

// 시리즈 순서에 대응하는 색. 최대 선택 수(8)를 넘으면 순환한다.
export function seriesColor(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length]
}
