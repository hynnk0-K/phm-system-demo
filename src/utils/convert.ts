// 화면의 문자열 값 ↔ 요청/상태 값 변환 공통 헬퍼
// 느슨한 입력 타입(빈값/숫자/배열 등)을 요청 파라미터·페이로드나 필터 상태로 정규화한다.

// ── 편집 폼 입력값 → 요청 페이로드 ──────────────────────────────

// 빈 문자열(공백 포함)이면 undefined, 아니면 trim된 문자열
export function optionalText(value: string): string | undefined {
  return value.trim() || undefined
}

// 빈 문자열이거나 숫자로 파싱 불가면 undefined, 아니면 number
export function optionalNumber(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const parsed = Number(trimmed)
  return Number.isNaN(parsed) ? undefined : parsed
}

// ── 요청/응답값 → 편집 폼 입력값 ───────────────────────────────

// 숫자 응답값 → 편집 폼 문자열 (null/undefined는 빈 문자열). optionalNumber의 역방향.
export function toInputText(value: number | null | undefined): string {
  return value === undefined || value === null ? '' : String(value)
}

// ── 검색 필터값: 셀렉트 값 ↔ 쉼표 결합 문자열(멀티 필터 상태) ↔ API 파라미터 ──

// 셀렉트 값 → 문자열 (undefined는 빈 문자열, 배열이면 쉼표 결합)
export function toFilterValue(value: string | number | (string | number)[] | undefined): string {
  if (Array.isArray(value)) return value.map(String).join(',')
  return value === undefined ? '' : String(value)
}

// 쉼표 결합 문자열 → 문자열 배열 (공백/빈값 제거)
export function toFilterValues(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

// 멀티 셀렉트 값(배열/단일) → 쉼표 결합 문자열
export function toMultiFilterValue(
  value: string | number | (string | number)[] | undefined,
): string {
  if (!Array.isArray(value)) return toFilterValue(value)
  return value.map(String).join(',')
}

// 단일 문자열 → 숫자 ID (빈값/NaN은 undefined)
export function toFilterId(value: string): number | undefined {
  const id = Number(value)
  return value !== '' && !Number.isNaN(id) ? id : undefined
}

// 쉼표 결합 문자열 → 숫자 ID 배열 (NaN 제거, 빈값이면 빈 배열)
export function toFilterIds(value: string): number[] {
  return toFilterValues(value)
    .map((item) => Number(item))
    .filter((id) => !Number.isNaN(id))
}

// ── API 멀티 파라미터: 빈 배열이면 undefined로 (쿼리에서 생략) ──

// 멀티 필터 문자열 → 문자열 배열 또는 undefined (빈값). API 멀티셀렉트 파라미터용
export function toValuesParam(value: string): string[] | undefined {
  const values = toFilterValues(value)
  return values.length ? values : undefined
}

// 멀티 필터 문자열 → 숫자 ID 배열 또는 undefined (빈값). API 멀티셀렉트 파라미터용
export function toIdsParam(value: string): number[] | undefined {
  const ids = toFilterIds(value)
  return ids.length ? ids : undefined
}
