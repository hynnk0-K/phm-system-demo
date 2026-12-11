import { toDisplayDate } from '@/utils/date'

// 알람 이력 / 통지·오더 이력이 공유하는 엑셀 파일명 규칙.
// 노드 필터(샵/라인/스테이션/설비)는 이름 조회가 필요해 제외하고, 라벨 변환이 쉬운 공통 필터만 붙인다.

// 두 화면 공통 필터 값(코드/ISO 문자열). period 키는 화면마다 달라 여기서 통일해 받는다.
export interface CommonExcelFilterValues {
  periodStart?: string
  periodEnd?: string
  diagnosisType?: string // 쉼표 결합 코드
  dataType?: string // 쉼표 결합 코드
  alarmStatus?: string // 쉼표 결합 코드
}

// 코드 → 라벨 변환기. useCodeOptions/useDiagDataTypeOptions의 getLabel을 넘긴다(유틸은 composable 호출 불가).
export interface CommonExcelFilterLabelers {
  diagDataType: (code: string) => string
  healthStatus: (code: string) => string
}

// 쉼표 결합 코드 → 라벨(쉼표 결합). 값 없으면 빈 문자열.
function labelize(value: string | undefined, getLabel: (code: string) => string): string {
  if (!value) return ''

  return value
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean)
    .map(getLabel)
    .filter(Boolean)
    .join(',')
}

// baseName + 선택된 공통 필터 라벨로 엑셀 파일명 조립. 예: "알람 이력_2026-05-27~2026-05-27_경고.xlsx"
export function buildExcelFileName(
  baseName: string,
  filters: CommonExcelFilterValues,
  labelers: CommonExcelFilterLabelers,
): string {
  const segments: string[] = []

  const start = filters.periodStart ? toDisplayDate(filters.periodStart) : ''
  const end = filters.periodEnd ? toDisplayDate(filters.periodEnd) : ''
  if (start || end) {
    segments.push(`${start}~${end}`)
  }

  const diag = labelize(filters.diagnosisType, labelers.diagDataType)
  if (diag) segments.push(diag)

  const dataType = labelize(filters.dataType, labelers.diagDataType)
  if (dataType) segments.push(dataType)

  const alarm = labelize(filters.alarmStatus, labelers.healthStatus)
  if (alarm) segments.push(alarm)

  // 파일명 사용 불가 문자 치환
  const suffix = segments.join('_').replace(/[\\/:*?"<>|]/g, '-')

  return suffix ? `${baseName}_${suffix}.xlsx` : `${baseName}.xlsx`
}
