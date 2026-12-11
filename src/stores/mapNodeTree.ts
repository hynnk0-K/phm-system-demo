import { defineStore } from 'pinia'
import { ref } from 'vue'

import { getMapNodeTree, type MapNodeTreeItem } from '@/apis/mapNodes/mapNodeApi'
import { callApi } from '@/utils/api/callApi'

// 맵 노드 트리(/map-nodes/tree)를 앱 전역에서 공유하는 캐시 store
export const useMapNodeTreeStore = defineStore('map-node-tree', () => {
  const treeWithoutEquipment = ref<MapNodeTreeItem[]>([])
  const treeWithEquipment = ref<MapNodeTreeItem[]>([])
  const registeredTreeWithoutEquipment = ref<MapNodeTreeItem[]>([])
  const registeredTreeWithEquipment = ref<MapNodeTreeItem[]>([])

  type TreeCacheKey =
    | 'withoutEquipment'
    | 'withEquipment'
    | 'registeredWithoutEquipment'
    | 'registeredWithEquipment'

  const loaded: Record<TreeCacheKey, boolean> = {
    withoutEquipment: false,
    withEquipment: false,
    registeredWithoutEquipment: false,
    registeredWithEquipment: false,
  }
  const loadingPromises: Partial<Record<TreeCacheKey, Promise<void>>> = {}

  function getCacheKey(includeEquipment: boolean, hasEquipment: boolean): TreeCacheKey {
    if (hasEquipment) {
      return includeEquipment ? 'registeredWithEquipment' : 'registeredWithoutEquipment'
    }

    return includeEquipment ? 'withEquipment' : 'withoutEquipment'
  }

  function getTree(includeEquipment = false, hasEquipment = false): MapNodeTreeItem[] {
    const key = getCacheKey(includeEquipment, hasEquipment)

    if (key === 'registeredWithEquipment') return registeredTreeWithEquipment.value
    if (key === 'registeredWithoutEquipment') return registeredTreeWithoutEquipment.value
    if (key === 'withEquipment') return treeWithEquipment.value
    return treeWithoutEquipment.value
  }

  // force: 이미 받은 트리가 있어도 다시 받는다. (노드·설비를 저장해 트리가 바뀐 뒤 갱신용)
  async function loadMapNodeTree(
    includeEquipment = false,
    hasEquipment = false,
    force = false,
  ): Promise<void> {
    const key = getCacheKey(includeEquipment, hasEquipment)

    if (loaded[key] && !force) {
      return
    }

    // 진행 중인 요청이 있으면 재요청하지 않고 그 결과를 공유한다.
    const existing = loadingPromises[key]
    if (existing) {
      return existing
    }

    const promise = (async () => {
      const items = await callApi(() => getMapNodeTree({ includeEquipment, hasEquipment }), {
        errorToast: { text: '노드 정보를 불러오지 못했습니다.' },
      })

      if (items) {
        if (key === 'registeredWithEquipment') registeredTreeWithEquipment.value = items
        else if (key === 'registeredWithoutEquipment') registeredTreeWithoutEquipment.value = items
        else if (key === 'withEquipment') treeWithEquipment.value = items
        else treeWithoutEquipment.value = items
        loaded[key] = true
      }
    })().finally(() => {
      loadingPromises[key] = undefined
    })

    loadingPromises[key] = promise

    return promise
  }

  // 노드 계층은 설비 포함 여부와 무관하므로 로드된 트리 중 아무거나 사용한다.
  function getLoadedTree(): MapNodeTreeItem[] {
    return treeWithoutEquipment.value.length ? treeWithoutEquipment.value : treeWithEquipment.value
  }

  function getMapNodeChain(nodeId: number): MapNodeTreeItem[] {
    return findMapNodeChain(getLoadedTree(), nodeId)
  }

  // URL 경로의 code → 내부 노드 id. nodeType로 좁혀 코드 충돌을 피한다.
  // 트리 미로드/미매핑 시 undefined (computed에서 쓰면 로드 후 자동 재계산).
  function getNodeIdByCode(code: string, nodeType?: string): number | undefined {
    return findNode(
      getLoadedTree(),
      (item) => item.code === code && (nodeType == null || item.nodeType === nodeType),
    )?.id
  }

  // 내부 노드 id → URL 경로용 code.
  function getNodeCodeById(nodeId: number): string | undefined {
    return findNode(getLoadedTree(), (item) => item.id === nodeId)?.code
  }

  function getStationNodeIdByCode(sublineCode: string, stationCode: string): number | undefined {
    const subline = findNode(
      getLoadedTree(),
      (node) => node.nodeType === 'SUBLINE' && node.code === sublineCode,
    )
    return subline?.children?.find(
      (node) => node.nodeType === 'STATION' && node.code === stationCode,
    )?.id
  }

  return {
    getTree,
    loadMapNodeTree,
    getMapNodeChain,
    getNodeIdByCode,
    getNodeCodeById,
    getStationNodeIdByCode,
  }
})

// 트리를 DFS로 훑어 조건에 맞는 첫 노드를 찾는다.
function findNode(
  items: MapNodeTreeItem[],
  predicate: (item: MapNodeTreeItem) => boolean,
): MapNodeTreeItem | undefined {
  for (const item of items) {
    if (predicate(item)) {
      return item
    }

    const found = findNode(item.children ?? [], predicate)

    if (found) {
      return found
    }
  }

  return undefined
}

function findMapNodeChain(items: MapNodeTreeItem[], nodeId: number): MapNodeTreeItem[] {
  for (const item of items) {
    if (item.id === nodeId) {
      return [item]
    }

    const childChain = findMapNodeChain(item.children ?? [], nodeId)

    if (childChain.length > 0) {
      return [item, ...childChain]
    }
  }

  return []
}
