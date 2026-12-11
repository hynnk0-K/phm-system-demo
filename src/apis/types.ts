// 페이지네이션 목록 API 공통 응답/언래핑.
// 도메인별 api 모듈에서 중복 정의하지 말고 여기 것을 쓴다.

// OpenAPI spec의 meta 타입이 불명확하여 Spring Data 페이지네이션 관례로 정의
export interface PageMeta {
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface ApiListResponse<T> {
  data?: T[]
  meta?: PageMeta
}

export interface PagedResult<T> {
  data: T[]
  total: number
}

export function unwrapList<T>(response: ApiListResponse<T>): PagedResult<T> {
  return {
    data: response.data ?? [],
    total: response.meta?.totalElements ?? 0,
  }
}
