// 값이 있는 필드만 골라 라우트 query 객체(문자열 값)로 변환한다.
// 빈 값(undefined/null/'')은 제외하고 숫자는 문자열로 바꾼다.
// 화면 이동 시 필터/조건을 query 로 prefill 할 때 공통으로 사용한다.
export type RouteQueryValue = string | number | undefined | null

export function buildRouteQuery(input: Record<string, RouteQueryValue>): Record<string, string> {
  const query: Record<string, string> = {}

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null || value === '') continue
    query[key] = String(value)
  }

  return query
}
