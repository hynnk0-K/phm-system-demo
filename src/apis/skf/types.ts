// SKF(외부 진동 서버) API 타입 정의.
// 진동 데이터 조회는 모두 백엔드 API(/plc-data/vm-*)로 이관됐다.
// 여기 남은 것은 관리자 화면(설비 진단 설정, VM 시스템 연결)용 트리·노드 조회뿐이다.

export interface SkfTreeNode {
  id: string | number
  label: string
  online: boolean
  children: SkfTreeNode[]
}

export interface SkfNodeData {
  NodeName: string
}
