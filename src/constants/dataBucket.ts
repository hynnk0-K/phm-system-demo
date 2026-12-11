// 시계열 집계 단위. 백엔드 bucket 파라미터와 1:1 대응하며,
// 미지정 시 백엔드가 조회 기간 길이로 자동 선택한다. (≤10m→raw / ≤2h→1m / ≤2d→10m / ≤30d→1h / 그 이상→1d)
export type DataBucket = 'raw' | '1m' | '10m' | '1h' | '1d'

// 캔들은 raw를 지원하지 않는다. (원본 1건은 시/고/저/종가가 같아 몸통이 생기지 않음)
export type CandleBucket = Exclude<DataBucket, 'raw'>

export interface DataBucketItem {
  label: string
  value: DataBucket
  disabled?: boolean
}

// 집계 단위 선택 UI(AppButtonGroup)용 항목
export const DATA_BUCKET_ITEMS: DataBucketItem[] = [
  { label: 'Raw', value: 'raw' },
  { label: '1분', value: '1m' },
  { label: '10분', value: '10m' },
  { label: '1시간', value: '1h' },
  { label: '1일', value: '1d' },
]

// 백엔드가 자동 선택해 돌려준 bucket 문자열을 화면 상태(DataBucket)로 좁힌다.
export function normalizeDataBucket(raw?: string): DataBucket {
  return DATA_BUCKET_ITEMS.find((item) => item.value === raw)?.value ?? 'raw'
}

// 캔들은 raw 를 지원하지 않는다
export const CANDLE_BUCKET_ITEMS: DataBucketItem[] = DATA_BUCKET_ITEMS.filter(
  (item) => item.value !== 'raw',
)

// 캔들 조회에 넘길 버킷. raw 는 지원하지 않으므로 가장 작은 집계 단위로 올린다.
export function toCandleBucket(bucket: DataBucket): CandleBucket {
  return bucket === 'raw' ? '1m' : bucket
}
