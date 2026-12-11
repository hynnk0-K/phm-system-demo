import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  type DiagDataTypeTreeItem,
  getDiagDataTypeTree,
} from '@/apis/diagDataTypes/diagDataTypeApi'
import { callApi } from '@/utils/api/callApi'

// 진단타입(DIAG_TYPE)/데이터타입(DATA_TYPE) 트리를 앱 전역에서 공유하는 캐시 store
export const useDiagDataTypeStore = defineStore('diag-data-type', () => {
  // type(DIAG_TYPE|DATA_TYPE) → 노드 목록
  const nodesByType = ref<Record<string, DiagDataTypeTreeItem[]>>({})

  // 로드 완료/진행 중 추적 (UI 상태가 아니므로 reactive로 두지 않는다)
  let loaded = false
  let loadingPromise: Promise<void> | null = null

  async function load(force = false): Promise<void> {
    if (!force && loaded) {
      return
    }

    // 진행 중인 요청이 있으면 재요청하지 않고 그 결과를 공유한다.
    if (!force && loadingPromise) {
      return loadingPromise
    }

    const promise = (async () => {
      const tree = await callApi(() => getDiagDataTypeTree(), {
        errorToast: { text: '진단타입/데이터타입 정보를 불러오지 못했습니다.' },
      })

      if (tree) {
        nodesByType.value = indexByType(tree)
        loaded = true
      }
    })().finally(() => {
      loadingPromise = null
    })

    loadingPromise = promise

    return promise
  }

  // 진단/데이터타입이 수정되면 캐시를 비워 다음 사용 시 다시 불러오게 한다.
  function invalidate(): void {
    loaded = false
    loadingPromise = null
    nodesByType.value = {}
  }

  return { nodesByType, load, invalidate }
})

// 트리를 순회해 node.type 별로 평탄화한다.
function indexByType(tree: DiagDataTypeTreeItem[]): Record<string, DiagDataTypeTreeItem[]> {
  const byType: Record<string, DiagDataTypeTreeItem[]> = {}

  function walk(nodes: DiagDataTypeTreeItem[]): void {
    for (const node of nodes) {
      if (node.type) {
        ;(byType[node.type] ??= []).push(node)
      }
      const children = node.children
      if (Array.isArray(children) && children.length > 0) {
        walk(children as DiagDataTypeTreeItem[])
      }
    }
  }

  walk(tree)
  return byType
}
