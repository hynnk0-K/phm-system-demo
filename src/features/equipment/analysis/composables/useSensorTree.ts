import { computed, ref, watch } from 'vue'

import {
  type EquipmentSensorTreeResponse,
  getEquipmentSensorTree,
} from '@/apis/equipments/equipmentDataApi'
import type { AppTreeSelectNode } from '@/components/app/AppTreeSelect.vue'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { callApi } from '@/utils/api/callApi'

/** 선택 가능한 태그(센서) 하나. 선택값이자 차트 조회 단위다. */
export interface SensorTreeSensor {
  sensorId: number
  sensorName: string
  diagTypeCode: string
  diagTypeName: string
  // SKF 노드 타입. 진동 데이터의 차트 종류(진동/스칼라) 분기 기준이다.
  nodeType?: number
}

/** 진단타입 셀렉트 하나(= 설비 하나)가 필요로 하는 정보 */
export interface SensorTreeEquipment {
  equipmentId: number
  equipmentName: string
  // AppTreeSelect data. 루트가 설비 1개이고 그 아래 진단타입 > 태그(센서)가 붙는다.
  nodes: AppTreeSelectNode[]
  // 이 설비에 속한 전체 센서. 다른 설비의 선택값과 섞이지 않게 거르고, 차트 제목에도 쓴다.
  sensors: SensorTreeSensor[]
  sensorIds: number[]
}

/**
 * 선택된 설비들의 진단타입 트리 조회.
 * 설비 선택이 바뀔 때마다 트리를 다시 받아 설비 수만큼의 셀렉트 데이터를 만든다.
 */
export function useSensorTree(source: { equipmentIds: () => number[] }) {
  const { localizedName } = useLocalizedName()

  const trees = ref<EquipmentSensorTreeResponse[]>([])

  const equipmentIds = computed(source.equipmentIds)
  // 배열 자체는 매번 새로 만들어지므로 문자열 키로 비교한다.
  const equipmentKey = computed(() => equipmentIds.value.join(','))

  watch(equipmentKey, load, { immediate: true })

  async function load(): Promise<void> {
    if (equipmentIds.value.length === 0) {
      trees.value = []
      return
    }

    const result = await callApi(() => getEquipmentSensorTree(equipmentIds.value), {
      errorToast: { text: '진단타입을 불러오지 못했습니다.' },
    })
    trees.value = result ?? []
  }

  // 셀렉트 순서는 설비 선택 순서를 따른다. (응답 순서에 의존하지 않는다)
  const equipments = computed<SensorTreeEquipment[]>(() =>
    equipmentIds.value
      .map((id) => trees.value.find((tree) => tree.equipmentId === id))
      .filter((tree): tree is EquipmentSensorTreeResponse => tree !== undefined)
      .map(toSensorTreeEquipment),
  )

  function toSensorTreeEquipment(tree: EquipmentSensorTreeResponse): SensorTreeEquipment {
    const equipmentId = tree.equipmentId ?? 0
    const equipmentName = localizedName({
      nameKo: tree.equipmentNameKo,
      nameEn: tree.equipmentNameEn,
    })

    // 진단타입 그룹을 한 번만 순회해서 셀렉트 트리와 센서 목록을 함께 만든다.
    // 센서 표시명은 tagName(PLC 태그)이 아니라 로케일에 맞는 nameKo/nameEn 을 쓴다.
    const groups = (tree.diagTypes ?? []).map((diagType) => ({
      diagTypeCode: diagType.diagTypeCode ?? '',
      diagTypeName: diagType.diagTypeCodeName ?? diagType.diagTypeCode ?? '',
      sensors: (diagType.sensors ?? [])
        .filter((sensor) => sensor.id !== undefined)
        .map((sensor) => ({
          sensorId: sensor.id ?? 0,
          sensorName: localizedName({ nameKo: sensor.nameKo, nameEn: sensor.nameEn }),
          diagTypeCode: diagType.diagTypeCode ?? '',
          diagTypeName: diagType.diagTypeCodeName ?? diagType.diagTypeCode ?? '',
          nodeType: sensor.nodeType,
        })),
    }))

    const diagTypeNodes: AppTreeSelectNode[] = groups.map((group) => ({
      // 설비/진단타입 노드는 선택 대상이 아니므로 센서 id와 겹치지 않는 문자열 키를 쓴다.
      id: `diag-${equipmentId}-${group.diagTypeCode}`,
      label: group.diagTypeName,
      children: group.sensors.map((sensor) => ({
        id: sensor.sensorId,
        label: sensor.sensorName,
      })),
    }))

    const sensors = groups.flatMap((group) => group.sensors)

    return {
      equipmentId,
      equipmentName,
      nodes:
        diagTypeNodes.length > 0
          ? [{ id: `equipment-${equipmentId}`, label: equipmentName, children: diagTypeNodes }]
          : [],
      sensors,
      sensorIds: sensors.map((sensor) => sensor.sensorId),
    }
  }

  return { equipments }
}
