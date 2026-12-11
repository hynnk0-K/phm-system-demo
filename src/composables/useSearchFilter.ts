import { computed, type InjectionKey, nextTick, provide, reactive, type Ref, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export interface SearchFilterField<TKey extends string = string> {
  key: TKey
  label: string
}

/** 재조회를 일으킨 동작. search=조회 버튼, reset=초기화, remove=칩 제거, query=쿼리 진입 */
export type SearchFilterTrigger = 'search' | 'reset' | 'remove' | 'query'

export interface SearchFilterChip {
  key: string
  label: string
}

// 조회 동작마다 +1 되는 신호. 같은 트리의 표(useAppTableData 등)가 inject 해
// watch 하면, 페이지에 tableRef/onSearch/defineExpose 없이도 "조회=항상 재조회"가 된다.
export const searchSignalKey: InjectionKey<Ref<number>> = Symbol('useSearchFilter:searchSignal')

// 초기화(reset) 전용 신호. 초기화는 필터뿐 아니라 표의 정렬까지 되돌려야 하므로
// 조회/칩 제거와 구분해서 따로 알린다. (초기화 시 searchSignal은 올리지 않는다 — 중복 조회 방지)
export const resetSignalKey: InjectionKey<Ref<number>> = Symbol('useSearchFilter:resetSignal')

export function useSearchFilter<TKey extends string>(options: {
  fields: SearchFilterField<TKey>[]
  // 어떤 동작으로 재조회가 일어났는지 함께 넘긴다.
  // (예: 초기화는 "조건을 채워 달라"는 안내를 띄우면 안 된다)
  onSearch?: (trigger: SearchFilterTrigger) => void
  // 종속(cascading) 필터 체인. 앞(상위) 키가 바뀌면 그 뒤(하위) 키들을 자동 초기화.
  // 단일 체인 예: ['shop', 'mainLine', 'subLine', 'station']
  // 여러 체인 예: [['shop', 'mainLine'], ['diagnosisType', 'dataType']]
  cascade?: TKey[] | TKey[][]
  // 기본값. 초기 시드 + 초기화(reset) 시 빈 값 대신 이 값으로 복원한다. (예: 기간 기본값)
  defaults?: Partial<Record<TKey, string>>
  // route.query를 1회성 시드로 소비한다. (헤더/타화면에서 ?key=value로 진입)
  // - 필드 키와 일치하는 문자열만 filters/appliedFilters에 시드(defaults보다 우선)하고 재조회
  // - 같은 라우트 탭 재진입(쿼리만 변경)도 watch로 재적용
  // - 적용 후 URL에서 쿼리를 제거해 초기화/새로고침 시 되살아나지 않게 한다
  consumeQuery?: boolean
}) {
  const { fields, onSearch = () => {}, cascade = [], defaults, consumeQuery = false } = options

  // 단일 체인(TKey[])이면 체인 하나로 감싸 통일한다.
  const cascadeChains: TKey[][] =
    cascade.length > 0 && Array.isArray(cascade[0]) ? (cascade as TKey[][]) : [cascade as TKey[]]

  function makeRecord(): Record<string, string> {
    const record = Object.fromEntries(fields.map((f) => [f.key, '']))
    if (defaults) Object.assign(record, defaults)
    return record
  }

  const filters = reactive(makeRecord())
  const appliedFilters = reactive(makeRecord())

  // 조회 동작마다 증가. 하위 표가 inject(searchSignalKey)로 구독한다.
  const searchSignal = ref(0)
  provide(searchSignalKey, searchSignal)

  // 초기화 시에만 증가. 하위 표가 정렬까지 되돌린 뒤 재조회한다.
  const resetSignal = ref(0)
  provide(resetSignalKey, resetSignal)

  // route.query 1회성 소비: 시드(필드 키와 일치하는 문자열만) → 재조회 → URL 쿼리 제거
  if (consumeQuery) {
    const route = useRoute()
    const router = useRouter()

    watch(
      () => route.query,
      async (query) => {
        if (Object.keys(query).length === 0) return

        // 다른 화면에서 전달한 조건은 이전 조회 조건과 섞지 않고 교체한다.
        const hasFilterQuery = fields.some((f) => {
          const value = query[f.key]
          return typeof value === 'string' && value !== ''
        })
        if (!hasFilterQuery) return

        const nextFilters = makeRecord()
        fields.forEach((f) => {
          const value = query[f.key]
          if (typeof value === 'string' && value) nextFilters[f.key] = value
        })

        let changed = false
        fields.forEach((f) => {
          const value = nextFilters[f.key]
          if (filters[f.key] !== value || appliedFilters[f.key] !== value) {
            filters[f.key] = value
            appliedFilters[f.key] = value
            changed = true
          }
        })
        if (changed) {
          searchSignal.value += 1
          // 이 시드는 소비자의 setup 실행 도중에 일어난다. onSearch가 아래쪽에 선언된 상태를
          // 참조해도 안전하도록 한 틱 미룬다. (표 재조회용 searchSignal은 즉시 올린다)
          await nextTick()
          onSearch('query')
        }

        await router.replace({ query: {} })
      },
      { immediate: true },
    )
  }

  const activeFilterChips = computed<SearchFilterChip[]>(() =>
    fields
      .filter((f) => appliedFilters[f.key])
      .map((f) => ({ key: f.key, label: appliedFilters[f.key] })),
  )

  function handleSearch(): void {
    fields.forEach((f) => {
      appliedFilters[f.key] = filters[f.key].trim()
    })

    searchSignal.value += 1
    onSearch('search')
  }

  function removeFilter(key: string): void {
    const field = fields.find((f) => f.key === key)
    if (!field) return

    filters[field.key] = ''
    appliedFilters[field.key] = ''

    searchSignal.value += 1
    onSearch('remove')
  }

  function handleReset(): void {
    fields.forEach((f) => {
      const value = defaults?.[f.key] ?? ''
      filters[f.key] = value
      appliedFilters[f.key] = value
    })

    resetSignal.value += 1
    onSearch('reset')
  }

  function updateFilter(key: TKey, value: string): void {
    const changed = filters[key] !== value
    filters[key] = value
    if (!changed) return

    // 종속 필터: 상위 키가 바뀌면 같은 체인의 그 뒤(하위) 키들을 초기화
    cascadeChains.forEach((chain) => {
      const index = chain.indexOf(key)
      if (index >= 0) {
        chain.slice(index + 1).forEach((childKey) => {
          filters[childKey] = ''
        })
      }
    })
  }

  return {
    filters: filters as Record<TKey, string>, // 입력 중인 필터 값 (v-model 바인딩용)
    appliedFilters: appliedFilters as Record<TKey, string>, // 조회 확정 값 (API 파라미터)
    activeFilterChips, // 활성 필터 칩 목록 (FilterChips에 전달)
    handleSearch, // 조회 버튼 클릭 / 엔터 시 호출 → appliedFilters 갱신 후 onSearch 실행
    handleReset, // 초기화 버튼 클릭 시 호출 → 모든 필터 비우고 재조회
    removeFilter, // 필터 칩 제거 시 호출 → 해당 키 초기화 후 onSearch 재실행
    updateFilter, // 필터 입력 변경 시 호출 → filters[key] 갱신 (페이지마다 손으로 만들 필요 없음)
  }
}
