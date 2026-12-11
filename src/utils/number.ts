// 숫자 표시 포맷 유틸

// 소수점 최대 maxFractionDigits 자리로 반올림하되, 불필요한 끝 0 은 제거한다.
// 정수는 정수 그대로 유지된다.
// 예: 7000 → "7000", 42.61443 → "42.6144", 1.0341536583 → "1.0342", null → ""
export function formatDecimal(value?: number | null, maxFractionDigits = 4): string {
  if (value == null) return ''
  return String(Number(value.toFixed(maxFractionDigits)))
}
