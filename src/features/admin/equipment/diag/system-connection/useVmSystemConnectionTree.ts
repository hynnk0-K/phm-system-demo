import { computed, ref } from 'vue'

import { getInfoInterfaceList, type InfoInterfaceResponse } from '@/apis/interfaces/interfaceApi'
import { getSkfTreeData } from '@/apis/skf/skfApi'
import type { SkfTreeNode } from '@/apis/skf/types'
import { callApi } from '@/utils/api/callApi'

// 트리 한 행. 루트(인터페이스)와 SKF 자식 노드를 같은 평면 배열로 다루기 위해 통합 타입.
export interface VmSystemItem {
  id: string
  interfaceId?: number
  referenceId?: string
  displayId: string
  name: string
  connection: string
  address: string
  depth: number
  parentId?: string
  rootId?: string
  selectable?: boolean
  expandable?: boolean
  // 선택 가능한 설비 노드일 때, 그 하위 잎(센서 채널) 목록. POST children 페이로드용.
  leafChildren?: VmSystemChild[]
}

// 선택된 설비 하위의 잎(센서 채널) 노드. POST children 페이로드(DiagChildRequest)에 사용.
export interface VmSystemChild {
  id: number
  label: string
}

// 모달 선택 결과. 부모(DiagTable)에 emit해서 row 값 갱신에 사용.
export interface VmSystemSelection {
  interfaceId: number | undefined
  interfaceName: string
  referenceId: string
  nodeName: string
  // 선택된 설비 하위 잎 노드들(센서 채널). 저장 시 children으로 전송.
  children: VmSystemChild[]
}

// 모달 오픈 시 미리 선택돼 있어야 할 값(기존 row가 가진 값들).
export interface VmSystemInitialSelection {
  selectedInterfaceName?: string
  selectedInterfaceId?: number
  selectedReferenceId?: string
}

// VM 시스템연결 모달의 트리 상태 + 동작을 담는 composable.
// - 루트(인터페이스)는 /info/interface API로 가져오고
// - 각 루트의 자식은 SKF의 /tree_data API로 lazy 로드한다.
export function useVmSystemConnectionTree() {
  const searchKeyword = ref('')
  const selectedSystemId = ref('')
  const expandedVmSystemIds = ref<Set<string>>(new Set())
  const rootSystems = ref<VmSystemItem[]>([])
  // 루트별로 SKF 자식 노드(평면화된 목록)를 캐싱. 같은 루트는 한 번만 로드.
  const skfChildrenByRootId = ref<Record<string, VmSystemItem[]>>({})
  const loading = ref(false)

  // 루트 + 모든 캐시된 자식들을 한 줄짜리 평면 배열로 합친다.
  const vmSystemItems = computed<VmSystemItem[]>(() =>
    rootSystems.value.flatMap((root) => [root, ...(skfChildrenByRootId.value[root.id] ?? [])]),
  )

  // 화면에 실제 그려지는 행 목록. 검색어 있으면 검색결과, 없으면 펼침 상태 기준 필터.
  const visibleVmSystems = computed(() => {
    if (searchKeyword.value.trim()) {
      return filteredVmSystems.value
    }

    return vmSystemItems.value.filter((item) => isVmSystemVisible(item))
  })

  // 검색어 기준으로 displayId/name/connection/address 부분일치 필터.
  const filteredVmSystems = computed(() => {
    const keyword = searchKeyword.value.trim().toLowerCase()

    if (!keyword) {
      return vmSystemItems.value
    }

    return vmSystemItems.value.filter((item) =>
      [item.displayId, item.name, item.connection, item.address].some((value) =>
        value.toLowerCase().includes(keyword),
      ),
    )
  })

  // 모달이 열릴 때 호출. 루트 목록을 받아오고, 기존 선택값에 맞춰 루트를 펼쳐서 초기 선택을 복원한다.
  async function openTree(initialSelection: VmSystemInitialSelection): Promise<void> {
    searchKeyword.value = ''
    await fetchRootSystems()

    const rootId = getInitialRootId(initialSelection)
    if (rootId) {
      await loadSkfChildrenForRoot(rootId)
      expandedVmSystemIds.value = new Set([rootId])
      selectedSystemId.value = getInitialTreeNodeId(rootId, initialSelection.selectedReferenceId)
    } else {
      expandedVmSystemIds.value = new Set()
      selectedSystemId.value = ''
    }
  }

  // 행 클릭 처리. 루트면 펼침 토글, 자식이면 선택(가능 시) + 펼침 토글(가능 시).
  async function handleRowClick(row: VmSystemItem): Promise<void> {
    if (row.depth === 0) {
      await toggleVmSystem(row.id)
      return
    }

    if (row.selectable) {
      selectedSystemId.value = row.id
    }

    if (row.expandable) {
      await toggleVmSystem(row.id)
    }
  }

  // 행 더블클릭 처리. 자식 노드면 선택을 즉시 확정(부모가 즉시 닫는 흐름에 사용).
  async function handleRowDblClick(row: VmSystemItem): Promise<VmSystemSelection | undefined> {
    if (row.depth === 0) {
      await toggleVmSystem(row.id)
      return undefined
    }

    if (!row.selectable) {
      return undefined
    }

    selectedSystemId.value = row.id
    return createSelection(row)
  }

  // 모달 확인 버튼에서 호출. 현재 선택된 행을 VmSystemSelection으로 변환해 반환.
  function confirmSelection(): VmSystemSelection | undefined {
    const selectedSystem = vmSystemItems.value.find((item) => item.id === selectedSystemId.value)

    if (!selectedSystem?.rootId) {
      return undefined
    }

    return createSelection(selectedSystem)
  }

  // 모달이 닫힐 때 트리 상태 초기화(다음 오픈 시 깨끗한 상태에서 다시 로드).
  function resetTree(): void {
    searchKeyword.value = ''
    selectedSystemId.value = ''
    expandedVmSystemIds.value = new Set()
    skfChildrenByRootId.value = {}
  }

  // 루트(VM 인터페이스) 목록을 /info/interface API에서 받아와 VmSystemItem으로 변환.
  async function fetchRootSystems(): Promise<void> {
    const result = await callApi(
      () =>
        getInfoInterfaceList({
          category: 'VM',
          size: 1000,
        }),
      {
        loading,
        errorToast: { text: '인터페이스 목록을 불러오지 못했습니다.' },
      },
    )

    rootSystems.value = result?.data.map(mapInterfaceToRootSystem) ?? []
    skfChildrenByRootId.value = {}
  }

  // 인터페이스 API 응답 1건을 트리 루트 행으로 변환.
  function mapInterfaceToRootSystem(item: InfoInterfaceResponse): VmSystemItem {
    return {
      id: `interface-${item.id}`,
      interfaceId: item.id,
      displayId: String(item.id),
      name: item.name,
      connection: item.accessPoint ?? '',
      address: item.address,
      depth: 0,
      rootId: undefined,
      selectable: false,
      expandable: true,
    }
  }

  // 초기 선택의 루트 id 결정. interfaceId 우선 → name 매칭 → 첫 루트 → '' 순으로 fallback.
  function getInitialRootId(initialSelection: VmSystemInitialSelection): string {
    if (initialSelection.selectedInterfaceId !== undefined) {
      const matchById = rootSystems.value.find(
        (item) => item.interfaceId === initialSelection.selectedInterfaceId,
      )
      if (matchById) return matchById.id
    }

    const matchByName = rootSystems.value.find(
      (item) => item.name === initialSelection.selectedInterfaceName,
    )
    return matchByName?.id ?? rootSystems.value[0]?.id ?? ''
  }

  // 초기 선택의 자식 노드 id 결정. referenceId가 매칭되는 캐시된 자식의 id를 반환.
  function getInitialTreeNodeId(rootId: string, selectedReferenceId?: string): string {
    if (!selectedReferenceId) {
      return ''
    }

    return (
      skfChildrenByRootId.value[rootId]?.find((item) => item.referenceId === selectedReferenceId)
        ?.id ?? ''
    )
  }

  // 선택된 자식 노드 + 소속 루트 정보를 묶어 부모로 emit할 selection 객체를 만든다.
  function createSelection(node: VmSystemItem): VmSystemSelection | undefined {
    const rootSystem = rootSystems.value.find((item) => item.id === node.rootId)

    if (!rootSystem) {
      return undefined
    }

    return {
      interfaceId: rootSystem.interfaceId,
      interfaceName: rootSystem.name,
      referenceId: node.referenceId ?? '',
      nodeName: node.displayId,
      children: node.leafChildren ?? [],
    }
  }

  // id를 펼침/접힘 토글. 처음 펼치는 루트는 SKF 자식 데이터를 lazy 로드한다.
  async function toggleVmSystem(id: string): Promise<void> {
    const next = new Set(expandedVmSystemIds.value)

    if (next.has(id)) {
      next.delete(id)
    } else {
      await loadSkfChildrenForRoot(id)
      next.add(id)
    }

    expandedVmSystemIds.value = next
  }

  function isVmSystemExpanded(id: string): boolean {
    return expandedVmSystemIds.value.has(id)
  }

  // 행이 화면에 보여야 하는지 판단. 부모 체인을 따라가며 모든 부모가 펼쳐져 있어야 visible.
  function isVmSystemVisible(item: VmSystemItem): boolean {
    let parentId = item.parentId

    while (parentId) {
      if (!expandedVmSystemIds.value.has(parentId)) {
        return false
      }

      parentId = vmSystemItems.value.find((candidate) => candidate.id === parentId)?.parentId
    }

    return true
  }

  // 루트의 SKF 자식 트리를 한 번만 로드해서 평면 배열로 캐싱. 이미 로드된 루트는 skip.
  async function loadSkfChildrenForRoot(rootId: string): Promise<void> {
    if (skfChildrenByRootId.value[rootId]) {
      return
    }

    const root = rootSystems.value.find((item) => item.id === rootId)
    if (!root?.interfaceId) {
      return
    }

    const interfaceId = root.interfaceId
    const result = await callApi(() => getSkfTreeData(interfaceId), {
      loading,
      errorToast: { text: 'SKF 트리 데이터를 불러오지 못했습니다.' },
    })

    skfChildrenByRootId.value = {
      ...skfChildrenByRootId.value,
      [rootId]: result ? flattenSkfTree(result, rootId, rootId, 1) : [],
    }
  }

  // SKF의 중첩 트리(SkfTreeNode[])를 화면 표시에 쓸 평면 VmSystemItem[]로 변환.
  // 자식들은 depth+1, parentId/rootId를 각자 가지고 한 줄짜리 배열로 펼쳐진다.
  function flattenSkfTree(
    nodes: SkfTreeNode[],
    rootId: string,
    parentId: string,
    depth: number,
  ): VmSystemItem[] {
    return nodes.flatMap((node) => {
      const id = `${rootId}-skf-${node.id}`
      const item: VmSystemItem = {
        id,
        // referenceId는 문자열로 저장/전송되므로, 응답 id가 숫자여도 문자열로 강제 변환한다.
        referenceId: String(node.id),
        displayId: node.label,
        name: '',
        connection: '',
        address: '',
        depth,
        parentId,
        rootId,
        // 설비(ED 프리 힛업존/순환팬) 레벨만 선택 가능.
        // 트리: 인터페이스(0) > 상위 그룹(1) > SKF 루트(2) > 설비/순환팬(3) > MOTOR(4~) > 센서채널.
        // 그 위 레벨은 펼치기 전용, 그 아래(MOTOR/센서채널)는 선택 불가.
        selectable: depth === 3,
        expandable: node.children.length > 0,
        // 설비 노드면 하위 잎(센서 채널)들을 미리 모아둔다(저장 시 children으로 전송).
        leafChildren: depth === 3 ? collectSkfLeaves(node) : undefined,
      }

      return [item, ...flattenSkfTree(node.children, rootId, id, depth + 1)]
    })
  }

  // 노드 하위의 잎(children 없는 노드 = 센서 채널)들을 {id, label}로 평면 수집.
  // 응답 id가 숫자(int64)이므로 number로 변환한다.
  function collectSkfLeaves(node: SkfTreeNode): VmSystemChild[] {
    if (node.children.length === 0) {
      return [{ id: Number(node.id), label: node.label }]
    }
    return node.children.flatMap(collectSkfLeaves)
  }

  return {
    searchKeyword,
    selectedSystemId,
    visibleVmSystems,
    loading,
    openTree,
    resetTree,
    handleRowClick,
    handleRowDblClick,
    confirmSelection,
    toggleVmSystem,
    isVmSystemExpanded,
  }
}
