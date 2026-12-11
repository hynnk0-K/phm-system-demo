// 센서/센서벌크 공통: 판정 타입에 따른 히스테리시스 입력 규칙 + 지속 시간 단위 변환.
// 지속 횟수(아날로그)와 지속 시간(디지털)은 함께 쓸 수 없다.
// - 디지털 값 판정 타입(BOOL 계열): 지속 시간(초)만 설정 가능
// - 아날로그 값 판정 타입(RANGE/NUM_TEXT/PHASE 등): 지속 횟수만 설정 가능

export const DIGITAL_JUDGE_TYPES = ['BOOL', 'BOOL_INV', 'BOOL_TEXT']

export function isDigitalJudgeType(judgeType: string): boolean {
  return DIGITAL_JUDGE_TYPES.includes(judgeType)
}

export function isAnalogJudgeType(judgeType: string): boolean {
  return judgeType !== '' && !isDigitalJudgeType(judgeType)
}

// 임계치 설정(정상/경고/위험 범위)을 쓰는 판정타입 (RANGE 계열)
export const RANGE_JUDGE_TYPES = ['RANGE', 'RANGE_INV']

export function isRangeJudgeType(judgeType: string): boolean {
  return RANGE_JUDGE_TYPES.includes(judgeType)
}

// 히스테리시스 지속 시간은 ms로 저장하고 화면에는 초 단위로 표시한다.
export function msToSeconds(ms: string): string {
  if (!ms) return ''
  const value = Number(ms)
  if (!Number.isFinite(value)) return ''
  return String(value / 1000)
}

export function secondsToMs(seconds: string): string {
  if (!seconds) return ''
  const value = Number(seconds)
  if (!Number.isFinite(value)) return ''
  return String(Math.round(value * 1000))
}
