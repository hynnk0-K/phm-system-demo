// 데이터 분석 화면 필터 키.
// sensorIds는 설비별 진단타입 트리에서 고른 태그(센서) id의 쉼표 결합 문자열이다.
// (설비별로 셀렉트가 나뉘어도 조회는 센서 id 목록 하나로 나간다)
export type AnalysisFilterKey =
  | 'shop'
  | 'mainLine'
  | 'subLine'
  | 'station'
  | 'equipmentId'
  | 'sensorIds'
  | 'periodCompare' // 기간비교 사용 여부. 설비를 하나만 고른 경우에만 켤 수 있다.
  | 'periodStart'
  | 'periodEnd'
  // 기간비교 B 구간. periodCompare 가 켜진 경우에만 쓴다.
  | 'comparePeriodStart'
  | 'comparePeriodEnd'
