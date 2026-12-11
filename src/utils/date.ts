import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import utc from 'dayjs/plugin/utc'

dayjs.extend(duration)
dayjs.extend(utc)

export const DATE_FORMAT = 'YYYY.MM.DD'
export const DATE_TIME_FORMAT = 'YYYY.MM.DD HH:mm'
export const DATE_TIME_SECONDS_FORMAT = 'YYYY.MM.DD HH:mm:ss'

// 빈 값/유효하지 않은 입력을 일관되게 처리하면서 포맷한다.
// 입력이 비어있으면 빈 문자열, 파싱 실패면 원본을 그대로 돌려준다.
function format(value: string | undefined, pattern: string): string {
  if (!value) return ''
  const date = dayjs(value)
  return date.isValid() ? date.format(pattern) : value
}

// 서버 ISO date-time 문자열을 'YYYY.MM.DD'로 표시
export function formatDate(value?: string): string {
  return format(value, DATE_FORMAT)
}

// 서버 ISO date-time 문자열을 'YYYY.MM.DD HH:mm'으로 표시
export function formatDateTime(value?: string): string {
  return format(value, DATE_TIME_FORMAT)
}

// 'YYYY.MM.DD HH:mm:ss' (초 단위까지) 표시
export function formatDateTimeWithSeconds(value?: string): string {
  return format(value, DATE_TIME_SECONDS_FORMAT)
}

// 날짜/시간 문자열을 'YYYY-MM-DD'로 변환 (SKF 등 date-only 파라미터용)
export function toDateOnly(value?: string): string {
  if (!value) return ''
  const date = dayjs(value.replace(/\./g, '-'))
  return date.isValid() ? date.format('YYYY-MM-DD') : ''
}

// 피커가 들고 있는 'YYYY.MM.DD[ HH:mm:ss]' 값을 서버용 ISO date-time(Z)으로 변환
export function toIsoDateTime(value?: string): string | undefined {
  if (!value) return undefined
  const date = dayjs.utc(value.replace(/\./g, '-'))
  return date.isValid() ? date.toISOString() : undefined
}

// Instant를 받는 API용: 피커의 로컬 시각을 UTC ISO date-time으로 변환한다.
export function toUtcIsoDateTime(value?: string): string | undefined {
  if (!value) return undefined
  const date = dayjs(value.replace(/\./g, '-'))
  return date.isValid() ? date.toISOString() : undefined
}

// 누적 시간(분)을 "N일 N시간 N분" 표시 문자열로 변환 (빈 값/음수는 빈 문자열)
export function formatElapsedMinutes(minutes?: number): string {
  if (minutes === undefined || minutes < 0) return ''
  const elapsed = dayjs.duration(minutes, 'minute')
  const days = Math.floor(elapsed.asDays())
  const hours = elapsed.hours()
  const mins = elapsed.minutes()
  const parts: string[] = []
  if (days) parts.push(`${days}일`)
  if (hours) parts.push(`${hours}시간`)
  if (mins || parts.length === 0) parts.push(`${mins}분`)
  return parts.join(' ')
}

// 현재 시각 기준 최근 N분 기간을 [시작, 종료] ('YYYY.MM.DD HH:mm:ss')로 반환
export function recentMinutesRange(minutes: number): [string, string] {
  const now = dayjs()
  return [
    now.subtract(minutes, 'minute').format(DATE_TIME_SECONDS_FORMAT),
    now.format(DATE_TIME_SECONDS_FORMAT),
  ]
}

// 'YYYY.MM.DD[ HH:mm[:ss]]' 등 입력에서 날짜 부분만 'YYYY.MM.DD'로 반환. 파싱 실패 시 빈 문자열.
export function toDisplayDate(value?: string): string {
  if (!value) return ''
  const date = dayjs(value.replace(/\./g, '-'))
  return date.isValid() ? date.format(DATE_FORMAT) : ''
}

// 기준 시각 ± N분 기간을 [시작, 종료] ('YYYY.MM.DD HH:mm:ss')로 반환. 파싱 실패 시 undefined.
export function minutesRangeAround(
  value: string | undefined,
  minutes: number,
): [string, string] | undefined {
  if (!value) return undefined
  const base = dayjs(value.replace(/\./g, '-'))
  if (!base.isValid()) return undefined
  return [
    base.subtract(minutes, 'minute').format(DATE_TIME_SECONDS_FORMAT),
    base.add(minutes, 'minute').format(DATE_TIME_SECONDS_FORMAT),
  ]
}
