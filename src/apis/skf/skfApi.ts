import axios from 'axios'

import anseongMockData from './anseong-rollpress-skf-tree.json'
import { createSkfMockTree, findSkfMockNodeById } from './skfMockData'
import type { SkfNodeData, SkfTreeNode } from './types'

// SKF는 별도 외부 서버라 자체 axios 인스턴스를 사용한다.
// 진동 데이터 조회는 모두 백엔드(/plc-data/vm-*)로 이관됐고, 관리자 화면용 트리 조회만 남았다.
// baseURL은 VITE_SKF_API_BASE_URL 환경변수, 없으면 /skf-api(프록시 가정).
const skfAxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_SKF_API_BASE_URL,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// VITE_SKF_TREE_MOCK=true일 때 mock 데이터를 사용한다(실 API 미연동 환경 대응).
const shouldUseMockTree = import.meta.env.VITE_SKF_TREE_MOCK === 'true'

const skfApiBaseUrl = (import.meta.env.VITE_SKF_API_BASE_URL as string | undefined) ?? ''

// mock 모드: 실제 요청은 보내지 않고, "보낼 요청"과 mock 응답값을 콘솔로 확인한다.
function logSkfMock(method: string, path: string, payload: unknown, response: unknown): void {
  console.info(`[SKF mock] ${method} ${skfApiBaseUrl}${path}`, { request: payload, response })
}

// 인터페이스(VM 루트 시스템) 1개의 SKF 트리 전체를 조회한다.
// 현재 코드는 안성 ROLL PRESS 연동 확인을 위해 고정 JSON을 임시로 반환한다.
// 현재는 모든 VM 시스템 연결에서 같은 트리가 표시된다.
// 운영 SKF /tree_data 연동이 확인되면 아래 기존 조회 로직의 주석을 해제하고,
// 임시 return anseongMockData와 JSON import를 제거한다.
export async function getSkfTreeData(_interfaceId: number): Promise<SkfTreeNode[]> {
  // if (shouldUseMockTree) {
  //   const mock = createSkfMockTree(interfaceId)
  //   logSkfMock('GET', `/tree_data/${interfaceId}`, undefined, mock)
  //   return mock
  // }

  // const { data } = await skfAxiosInstance.get<SkfTreeNode[]>(`/tree_data/${interfaceId}`)
  // return Array.isArray(data) ? data : []
  return anseongMockData
}

// SKF 트리 안 노드 1개의 상세 정보(NodeName 등)를 조회한다.
// 설비진단 목록에서 referenceId만 저장돼 있을 때 노드명을 다시 풀어내는 용도.
export async function getSkfNodeData(
  referenceId: string,
  interfaceId: string,
): Promise<SkfNodeData[]> {
  if (shouldUseMockTree) {
    const node = findSkfMockNodeById(createSkfMockTree(interfaceId), referenceId)
    const mock = node ? [{ NodeName: node.label }] : []
    logSkfMock('GET', '/node-data', { referenceId, interfaceId }, mock)
    return mock
  }

  const { data } = await skfAxiosInstance.get<SkfNodeData[]>('/node-data', {
    params: { referenceId, interfaceId },
  })
  return Array.isArray(data) ? data : []
}
