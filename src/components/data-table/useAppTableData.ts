import { computed, inject, type Ref, ref, watch, type WatchSource } from 'vue'

import { resetSignalKey, searchSignalKey } from '@/composables/useSearchFilter'

import type { DataTableSort } from './types'

export interface AppTableFetchParams {
  page: number
  pageSize: number
  /**
   * Spring pageable 정렬 파라미터(우선순위 순). 예: ['shopName,asc', 'issuedAt,desc']
   * 정렬 미적용이면 undefined. 서버 조회에 그대로 넘긴다.
   */
  sort?: string[]
  /**
   * 정렬 상태 원본(우선순위 순). 서버 페이징이 아니라 클라이언트가 이미 전체 데이터를 들고 있는 표에서
   * sortRows(allRows, sortState)로 직접 정렬한 뒤 페이지를 자를 때 쓴다.
   */
  sortState: DataTableSort[]
}

export interface AppTableFetchResult<T> {
  data: T[]
  total: number
}

export type AppTableFetcher<T> = (
  params: AppTableFetchParams,
) => Promise<AppTableFetchResult<T> | undefined>

interface UseAppTableDataOptions {
  refreshDeps?: WatchSource<unknown[]>
  initialPageSize?: number
  initialSort?: DataTableSort[]
  immediate?: boolean // false면 마운트 시 자동 조회하지 않는다. 모달처럼 열릴 때만 조회해야 할 때 끈다.
  refreshOnSearch?: boolean // 상위 useSearchFilter의 조회 신호를 구독해 검색조건이 그대로여도 조회 시 항상 재조회한다.
}

// 정렬 상태를 Spring pageable 형식으로 변환한다. (다중 정렬은 sort 파라미터를 우선순위 순으로 여러 개 보낸다)
function toSortParam(sorts: DataTableSort[]): string[] | undefined {
  return sorts.length > 0 ? sorts.map((sort) => `${sort.field},${sort.order}`) : undefined
}

function compareValues(left: unknown, right: unknown): number {
  if (left == null && right == null) return 0
  if (left == null) return -1
  if (right == null) return 1
  if (typeof left === 'number' && typeof right === 'number') return left - right

  return String(left).localeCompare(String(right))
}

// 정렬 필드는 런타임 문자열이라 인덱스 접근을 위해 Record로 좁힌다.
function getFieldValue<T>(row: T, field: string): unknown {
  return (row as Record<string, unknown>)[field]
}

/**
 * 전체 배열을 정렬한다(페이지 안이 아니라 전체 데이터 기준).
 * 서버 페이징이 아닌 표(정적 배열, 클라이언트가 전체 데이터를 가진 fetcher)에서 사용한다.
 * sorts는 우선순위 순이며, 앞 조건이 같을 때 뒤 조건으로 비교한다.
 */
export function sortRows<T>(rows: T[], sorts: DataTableSort[]): T[] {
  if (sorts.length === 0) {
    return rows
  }

  return [...rows].sort((left, right) => {
    for (const sort of sorts) {
      const direction = sort.order === 'asc' ? 1 : -1
      const result =
        compareValues(getFieldValue(left, sort.field), getFieldValue(right, sort.field)) * direction

      if (result !== 0) {
        return result
      }
    }

    return 0
  })
}

/**
 * AppTable과 짝을 이루는 composable
 * fetcher 함수 또는 정적 배열을 받아 rows/total/loading을 관리하고 page/pageSize/sort를 함께 관리한다.
 */
export function useAppTableData<T>(
  source: AppTableFetcher<T> | T[],
  options: UseAppTableDataOptions = {},
) {
  const rows = ref<T[]>([]) as Ref<T[]>
  const total = ref(0)
  const loading = ref(false)
  const error = ref(false)
  const currentPage = ref(1)
  const currentPageSize = ref(options.initialPageSize ?? 20)
  const currentSort = ref<DataTableSort[]>(options.initialSort ?? [])

  const fetcher: AppTableFetcher<T> = Array.isArray(source)
    ? async ({ page, pageSize }) => {
        const sorted = sortRows(source, currentSort.value)
        const start = (page - 1) * pageSize

        return { data: sorted.slice(start, start + pageSize), total: sorted.length }
      }
    : source

  async function fetch(
    params: AppTableFetchParams = {
      page: currentPage.value,
      pageSize: currentPageSize.value,
      sort: toSortParam(currentSort.value),
      sortState: currentSort.value,
    },
  ) {
    loading.value = true
    try {
      const result = await fetcher(params)
      if (result === undefined) {
        error.value = true
        rows.value = []
        total.value = 0
      } else {
        error.value = false
        rows.value = result.data
        total.value = result.total
      }
    } catch (err) {
      // fetcher가 throw해도(대개는 callApi가 undefined 반환) 에러 상태로 흡수한다.
      // 마운트/워처의 fire-and-forget fetch 호출부로 rejection이 전파되지 않도록.
      console.error(err)
      error.value = true
      rows.value = []
      total.value = 0
    } finally {
      loading.value = false
    }
  }

  // page/pageSize/sort 변경은 곧 재조회를 의미한다.
  // 외부(AppTable v-model)에서 값을 set하면 setter가 곧바로 fetch를 트리거한다.
  const page = computed<number>({
    get: () => currentPage.value,
    set: (value) => {
      currentPage.value = value
      fetch()
    },
  })
  const pageSize = computed<number>({
    get: () => currentPageSize.value,
    set: (value) => {
      currentPageSize.value = value
      currentPage.value = 1
      fetch()
    },
  })
  // 정렬은 전체 데이터 기준으로 다시 조회하되, 보던 페이지는 그대로 유지한다.
  const sort = computed<DataTableSort[]>({
    get: () => currentSort.value,
    set: (value) => {
      currentSort.value = value

      if (total.value === 0) {
        return
      }

      fetch()
    },
  })

  // 항상 1페이지부터 다시 조회한다.
  // 내부 ref를 직접 바꿔 setter의 fetch를 우회하므로, 중복 조회 없이 refresh가 직접 fetch를 await한다.
  async function refresh(): Promise<void> {
    currentPage.value = 1
    await fetch()
  }

  if (options.refreshDeps) {
    watch(options.refreshDeps, async () => {
      await refresh()
    })
  }

  // 조회/칩 제거 시 검색조건이 그대로여도 항상 재조회 (상위 useSearchFilter가 신호 provide).
  // 기본 활성, 명시적으로 false일 때만 끈다.
  if (options.refreshOnSearch !== false) {
    const searchSignal = inject(searchSignalKey, null)
    if (searchSignal) {
      watch(searchSignal, async () => {
        await refresh()
      })
    }

    // 초기화는 필터뿐 아니라 정렬도 초기 상태로 되돌린 뒤 1페이지부터 재조회한다.
    const resetSignal = inject(resetSignalKey, null)
    if (resetSignal) {
      watch(resetSignal, async () => {
        currentSort.value = options.initialSort ?? []
        await refresh()
      })
    }
  }

  // 마운트 시 초기 조회 (immediate: false면 호출부가 refresh로 직접 트리거한다)
  if (options.immediate ?? true) {
    fetch()
  }

  return { rows, total, loading, error, page, pageSize, sort, fetch, refresh }
}
