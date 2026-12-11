import { computed, type ComputedRef } from 'vue'
import { useRoute } from 'vue-router'

import { useMapNodeTreeStore } from '@/stores/mapNodeTree'

// URL 경로의 :nodeCode(예: /mainline/ELE)를 내부 노드 id로 변환한다.
// 라우트는 code만 받고 내부(패널/API)는 숫자 id를 그대로 쓰므로 경계에서만 변환한다.
// 트리가 로드되면 자동 재계산된다. code 미매핑/트리 미로드 시 undefined.
export function useRouteNodeId(nodeType?: string): ComputedRef<number | undefined> {
  const route = useRoute()
  const mapNodeTreeStore = useMapNodeTreeStore()

  return computed(() => {
    const raw = route.params.nodeCode
    const code = Array.isArray(raw) ? raw[0] : raw
    return code ? mapNodeTreeStore.getNodeIdByCode(code, nodeType) : undefined
  })
}
