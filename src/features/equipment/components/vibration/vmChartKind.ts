import { VIBRATION_DIAG_TYPE } from '@/constants/diagType'

// 진동 데이터의 차트 종류 분기.
// 진단타입이 VM 이어도 SKF 노드에 연결되지 않은 센서(nodeType null)가 섞여 있으므로,
// 실제 분기 기준은 진단타입 + 노드 타입 조합이다.

const VIBRATION_TYPES: readonly number[] = [10201, 11101, 11102, 11103] // 스펙트럼(FFT) 있음
const SCALAR_TYPES: readonly number[] = [10207, 10210, 11104] // 속도·부하·온도 등 단일값
const SKIP_TYPES: readonly number[] = [10224] // RECORDING — 그릴 차트 없음

export type VmChartKind = 'vibration' | 'scalar' | 'skip'

/**
 * 진동 전용 조회/렌더링 대상인지와, 맞다면 어떤 차트인지.
 * undefined 면 진동 전용 대상이 아니므로 일반 PLC 시계열로 다룬다.
 * (진단타입이 VM 이 아니거나, SKF 미연동 센서이거나, 모르는 노드 타입인 경우)
 */
export function resolveVmChartKind(
  diagTypeCode: string | undefined,
  nodeType: number | undefined,
): VmChartKind | undefined {
  if (diagTypeCode !== VIBRATION_DIAG_TYPE || nodeType == null) return undefined
  if (VIBRATION_TYPES.includes(nodeType)) return 'vibration'
  if (SCALAR_TYPES.includes(nodeType)) return 'scalar'
  if (SKIP_TYPES.includes(nodeType)) return 'skip'
  return undefined
}
