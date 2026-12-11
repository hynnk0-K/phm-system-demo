import { computed, onMounted } from 'vue'

import type { MapNodeTreeItem } from '@/apis/mapNodes/mapNodeApi'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'

export interface MapNodeOption {
  label: string
  value: string
}

interface UseMapNodeTreeOptionsParams {
  // true면 트리 조회 시 STATION 하위 설비(equipments)도 포함해 설비 옵션을 제공
  includeEquipment?: boolean
  hasEquipment?: boolean
}

// 맵 노드 트리(PLANT > SHOP > MAINLINE > SUBLINE > STATION) 셀렉트 옵션 제공.
// 캐시/dedupe는 useMapNodeTreeStore가 담당하고, 여기서는 옵션 변환만 한다.
export function useMapNodeTreeOptions(params: UseMapNodeTreeOptionsParams = {}) {
  const { localizedName } = useLocalizedName()
  const store = useMapNodeTreeStore()
  const includeEquipment = params.includeEquipment ?? false
  const hasEquipment = params.hasEquipment ?? false

  onMounted(() => {
    store.loadMapNodeTree(includeEquipment, hasEquipment)
  })

  const nodesByType = computed(() => indexByType(store.getTree(includeEquipment, hasEquipment)))

  // parentId 를 단일 또는 배열로 받는다. 비거나 미지정이면 해당 타입 전체를 반환한다.
  function nodeOptions(nodeType: string, parentId?: number | number[]): MapNodeOption[] {
    const parentIds = parentId === undefined ? [] : Array.isArray(parentId) ? parentId : [parentId]

    return (nodesByType.value[nodeType] ?? [])
      .filter(
        (node) =>
          parentIds.length === 0 ||
          (node.parentId !== undefined && parentIds.includes(node.parentId)),
      )
      .map((node) => ({ label: node.name, value: String(node.id) }))
  }

  // 설비 옵션. 설비도 트리의 EQUIPMENT 노드이며 parentId 가 STATION 노드 ID.
  // stationId 로 필터, 비거나 미지정이면 전체 설비
  function equipmentOptions(stationId?: number | number[]): MapNodeOption[] {
    const stationIds =
      stationId === undefined ? [] : Array.isArray(stationId) ? stationId : [stationId]

    return (nodesByType.value.EQUIPMENT ?? [])
      .filter(
        (node) =>
          stationIds.length === 0 ||
          (node.parentId !== undefined && stationIds.includes(node.parentId)),
      )
      .map((node) => ({
        label: localizedName({ nameKo: node.name, nameEn: node.nameEn }),
        value: String(node.id),
      }))
  }

  // 호기 > 유닛 > 설비처럼 중간 계층이 있어도 선택한 노드의 모든 하위를 찾는다.
  function descendantOptions(nodeType: string, parentId?: number | number[]): MapNodeOption[] {
    const parentIds = parentId === undefined ? [] : Array.isArray(parentId) ? parentId : [parentId]
    const options: MapNodeOption[] = []
    function walk(nodes: MapNodeTreeItem[], inScope: boolean): void {
      for (const node of nodes) {
        const selectedScope = inScope || parentIds.includes(node.id)
        if (selectedScope && node.nodeType === nodeType) {
          options.push({
            label:
              nodeType === 'EQUIPMENT'
                ? localizedName({ nameKo: node.name, nameEn: node.nameEn })
                : node.name,
            value: String(node.id),
          })
        }
        walk(node.children ?? [], selectedScope)
      }
    }
    walk(store.getTree(includeEquipment, hasEquipment), parentIds.length === 0)
    return options
  }

  return { nodeOptions, equipmentOptions, descendantOptions }
}

function indexByType(tree: MapNodeTreeItem[]): Record<string, MapNodeTreeItem[]> {
  const byType: Record<string, MapNodeTreeItem[]> = {}

  function walk(nodes: MapNodeTreeItem[]): void {
    for (const node of nodes) {
      const type = node.nodeType
      if (type) {
        if (!byType[type]) byType[type] = []
        byType[type].push(node)
      }
      if (node.children?.length) walk(node.children)
    }
  }

  walk(tree)
  return byType
}
