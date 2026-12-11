export interface SkfMockTreeNode {
  id: string
  label: string
  online: boolean
  children: SkfMockTreeNode[]
}

// 실제 tree_data 응답 구조에 맞춘 목업.
// 인터페이스 루트 > 설비(순환팬, 선택 가능) > MOTOR > MOTOR > 센서채널(잎)
// 실데이터처럼 id는 숫자 문자열을 쓴다(저장 시 referenceId=String(id), children id=Number(id)로 변환됨).
export function createSkfMockTree(interfaceId: string | number): SkfMockTreeNode[] {
  // 센서 채널(잎). 선택 불가, online 값 보유. id는 설비별 base로 고유화.
  const sensorChannels = (base: number): SkfMockTreeNode[] => [
    { id: String(base + 233), label: 'MOTOR-V', online: true, children: [] },
    { id: String(base + 234), label: 'MOTOR-E3', online: true, children: [] },
    { id: String(base + 231), label: 'MOTOR-T', online: false, children: [] },
    { id: String(base + 232), label: 'MOTOR-A', online: true, children: [] },
  ]

  // 설비 한 대: 순환팬(선택 가능) > MOTOR > MOTOR > 센서채널
  const fan = (no: number): SkfMockTreeNode => {
    const base = no * 1000
    return {
      id: String(90 + no),
      label: `ED 프리 힛업존 #${no} 순환팬`,
      online: false,
      children: [
        {
          id: String(base + 229),
          label: 'MOTOR',
          online: false,
          children: [
            {
              id: String(base + 230),
              label: 'MOTOR',
              online: false,
              children: sensorChannels(base),
            },
          ],
        },
      ],
    }
  }

  // 실데이터처럼 설비(순환팬)는 인터페이스 아래 2개 래퍼(상위 그룹 > SKF 루트) 밑에 위치한다.
  // → flatten 기준 인터페이스(0) > 상위 그룹(1) > SKF 루트(2) > 순환팬(3, 선택 가능).
  return [
    {
      id: '1',
      label: `ref-${interfaceId}-root`,
      online: false,
      children: [
        {
          id: '3',
          label: `ref-${interfaceId}`,
          online: false,
          children: [fan(1), fan(2), fan(3)],
        },
      ],
    },
  ]
}

export function findSkfMockNodeById(
  nodes: SkfMockTreeNode[],
  id: string,
): SkfMockTreeNode | undefined {
  for (const node of nodes) {
    if (node.id === id) {
      return node
    }

    const found = findSkfMockNodeById(node.children, id)
    if (found) {
      return found
    }
  }

  return undefined
}
