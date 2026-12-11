import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'

import {
  type DiagTypeTreeResponse,
  getEquipmentDiagTypeTree,
} from '@/apis/equipments/equipmentDataApi'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { callApi } from '@/utils/api/callApi'
import { toFilterIds, toFilterValues } from '@/utils/convert'

import type { MultiDataFilterKey, MultiDataSelection } from '../types'

/** 트리 리프. 체크 대상이자 차트 조회 단위다. */
export interface MultiDataTreeSensor {
  sensorId: number
  sensorName: string
  status: string
  // SKF 노드 타입. 진동/스칼라 차트 분기에 쓴다. SKF 미연동 센서면 없다.
  nodeType?: number
}

export interface MultiDataTreeEquipment {
  equipmentId: number
  equipmentName: string
  status: string
  tagCount: number
  sensors: MultiDataTreeSensor[]
}

export interface MultiDataTreeDiagType {
  diagTypeCode: string
  diagTypeName: string
  equipmentCount: number
  equipments: MultiDataTreeEquipment[]
}

// 행 키. rows 와 selectionByRowKey 가 같은 규칙을 써야 하므로 여기서만 만든다.
// 조회 직후 바로 그리는 행 수(첫 화면을 채우는 분량)와, 한가할 때마다 더 그리는 행 수
const FIRST_RENDER_COUNT = 50
const RENDER_STEP_COUNT = 200

function diagTypeKey(diagType: MultiDataTreeDiagType): string {
  return `diag-${diagType.diagTypeCode}`
}

function equipmentKey(diagType: MultiDataTreeDiagType, equipment: MultiDataTreeEquipment): string {
  return `${diagTypeKey(diagType)}-eq-${equipment.equipmentId}`
}

function sensorKey(
  diagType: MultiDataTreeDiagType,
  equipment: MultiDataTreeEquipment,
  sensor: MultiDataTreeSensor,
): string {
  return `${equipmentKey(diagType, equipment)}-sensor-${sensor.sensorId}`
}

/** 화면에 한 줄로 그려지는 노드. 트리를 평탄화해 표 형태로 렌더링한다. */
export type MultiDataTreeRow =
  | { kind: 'diagType'; key: string; diagType: MultiDataTreeDiagType }
  | {
      kind: 'equipment'
      key: string
      diagType: MultiDataTreeDiagType
      equipment: MultiDataTreeEquipment
    }
  | {
      kind: 'sensor'
      key: string
      diagType: MultiDataTreeDiagType
      equipment: MultiDataTreeEquipment
      sensor: MultiDataTreeSensor
    }

/**
 * 진단타입 > 설비 > 데이터(태그) 트리 조회 + 펼침 상태.
 * 조회 결과 자체가 선택 UI 이므로 필터가 확정될 때(appliedFilters)만 다시 받는다.
 */
export function useMultiDataTree(source: {
  appliedFilters: () => Record<MultiDataFilterKey, string>
}) {
  const { localizedName } = useLocalizedName()

  // 진단타입 > 설비 > 태그 수만 개의 객체를 Vue가 하나하나 반응형으로 감싸지 않도록 shallowRef로 둔다.
  // 트리는 조회 때마다 통째로 바꿔 끼우고 안쪽 값을 직접 고치지 않으므로 최상위 교체만 감지하면 된다.
  const diagTypes = shallowRef<MultiDataTreeDiagType[]>([])
  const loading = ref(false)
  // 접힌 노드만 담는다. 조회 직후에는 진단타입만 펼치고 설비는 접어 둔다.
  // (설비마다 데이터 태그가 여러 개라 전부 펼치면 수만 행을 한 번에 그려 화면이 멈춘다)
  const collapsedKeys = ref(new Set<string>())

  async function load(): Promise<void> {
    const f = source.appliedFilters()

    collapsedKeys.value = new Set()

    const result = await callApi(
      () =>
        getEquipmentDiagTypeTree({
          shopIds: toFilterIds(f.shop),
          mainlineIds: toFilterIds(f.mainLine),
          sublineIds: toFilterIds(f.subLine),
          stationIds: toFilterIds(f.station),
          diagTypeCodes: toFilterValues(f.diagnosisType),
          dataTypeCodes: toFilterValues(f.dataType),
          alarmLevels: toFilterValues(f.alarmLevel),
        }),
      { loading, errorToast: { text: '설비 데이터 목록을 불러오지 못했습니다.' } },
    )

    // 새 조회는 첫 화면 분량부터 다시 그린다.
    resetRenderLimit()
    diagTypes.value = (result ?? []).map(toDiagType)
    // 설비 행을 모두 접힌 상태로 시작한다. 설비를 펼치면 그 설비의 데이터(태그)만 그린다.
    collapsedKeys.value = new Set(
      diagTypes.value.flatMap((diagType) =>
        diagType.equipments.map((equipment) => equipmentKey(diagType, equipment)),
      ),
    )
  }

  function toDiagType(tree: DiagTypeTreeResponse): MultiDataTreeDiagType {
    const diagTypeCode = tree.diagTypeCode ?? ''

    return {
      diagTypeCode,
      diagTypeName: tree.diagTypeCodeName ?? diagTypeCode,
      equipmentCount: tree.equipmentCount ?? 0,
      equipments: (tree.equipments ?? []).map((equipment) => ({
        equipmentId: equipment.equipmentId ?? 0,
        equipmentName: localizedName({
          nameKo: equipment.equipmentNameKo,
          nameEn: equipment.equipmentNameEn,
        }),
        status: equipment.equipmentStatus ?? '',
        tagCount: equipment.tagCount ?? 0,
        sensors: (equipment.tags ?? []).map((tag) => ({
          sensorId: tag.id ?? 0,
          sensorName: localizedName({ nameKo: tag.nameKo, nameEn: tag.nameEn }),
          status: tag.status ?? '',
          nodeType: tag.nodeType,
        })),
      })),
    }
  }

  const rows = computed<MultiDataTreeRow[]>(() =>
    diagTypes.value.flatMap((diagType) => {
      const diagTypeRow: MultiDataTreeRow = {
        kind: 'diagType',
        key: diagTypeKey(diagType),
        diagType,
      }

      if (collapsedKeys.value.has(diagTypeRow.key)) return [diagTypeRow]

      return [
        diagTypeRow,
        ...diagType.equipments.flatMap((equipment) => {
          const equipmentRow: MultiDataTreeRow = {
            kind: 'equipment',
            key: equipmentKey(diagType, equipment),
            diagType,
            equipment,
          }

          if (collapsedKeys.value.has(equipmentRow.key)) return [equipmentRow]

          return [
            equipmentRow,
            ...equipment.sensors.map<MultiDataTreeRow>((sensor) => ({
              kind: 'sensor',
              key: sensorKey(diagType, equipment, sensor),
              diagType,
              equipment,
              sensor,
            })),
          ]
        }),
      ]
    }),
  )

  /**
   * 나눠서 그리기: 조회 직후에는 첫 화면 분량만 표에 넘기고,
   * 나머지는 브라우저가 한가할 때마다 조금씩 이어 붙인다.
   * (수천 행을 한 번에 그리면 화면이 수 초간 멈추므로, 긴 작업 한 번을 짧은 작업 여러 번으로 쪼갠다)
   */
  const renderLimit = ref(FIRST_RENDER_COUNT)
  let idleHandle: number | undefined

  const renderedRows = computed(() => rows.value.slice(0, renderLimit.value))

  // 아직 그리지 않은 행이 있으면 다음 한가한 시점에 이어 그린다. 이미 예약돼 있으면 다시 예약하지 않는다.
  function scheduleRenderRest(): void {
    if (idleHandle !== undefined || renderLimit.value >= rows.value.length) return

    idleHandle = requestIdleCallback(
      () => {
        idleHandle = undefined
        renderLimit.value += RENDER_STEP_COUNT
        scheduleRenderRest()
      },
      // 계속 바쁘더라도 이 시간 안에는 한 번 진행한다.
      { timeout: 300 },
    )
  }

  function resetRenderLimit(): void {
    if (idleHandle !== undefined) cancelIdleCallback(idleHandle)
    idleHandle = undefined
    renderLimit.value = FIRST_RENDER_COUNT
  }

  // 조회·펼치기로 행이 늘어나면 남은 행을 이어 그린다.
  watch(() => rows.value.length, scheduleRenderRest)

  onScopeDispose(() => {
    if (idleHandle !== undefined) cancelIdleCallback(idleHandle)
  })

  /**
   * 체크 가능한 전체 항목(행 키 → 선택 정보).
   * rows 와 달리 접힘 상태를 타지 않는다. 체크한 뒤 노드를 접어도 선택이 유지되어야 하므로
   * 체크 해석은 rows 가 아니라 항상 이 맵으로 한다.
   * computed 라 처음 읽힐 때(= 무언가를 체크했을 때) 한 번만 만들고, 다음 조회 전까지 재사용한다.
   * 조회 직후 체크가 없으면 만들지 않는다.
   */
  const selectionByRowKey = computed<Map<string, MultiDataSelection>>(
    () =>
      new Map(
        diagTypes.value.flatMap((diagType) =>
          diagType.equipments.flatMap((equipment) =>
            equipment.sensors.map<[string, MultiDataSelection]>((sensor) => [
              sensorKey(diagType, equipment, sensor),
              {
                sensorId: sensor.sensorId,
                sensorName: sensor.sensorName,
                equipmentId: equipment.equipmentId,
                equipmentName: equipment.equipmentName,
                diagTypeCode: diagType.diagTypeCode,
                diagTypeName: diagType.diagTypeName,
                nodeType: sensor.nodeType,
              },
            ]),
          ),
        ),
      ),
  )

  function clear(): void {
    resetRenderLimit()
    diagTypes.value = []
    collapsedKeys.value = new Set()
  }

  function toggleExpand(key: string): void {
    const next = new Set(collapsedKeys.value)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    collapsedKeys.value = next
  }

  function isExpanded(key: string): boolean {
    return !collapsedKeys.value.has(key)
  }

  return {
    rows,
    renderedRows,
    loading,
    selectionByRowKey,
    load,
    clear,
    toggleExpand,
    isExpanded,
  }
}
