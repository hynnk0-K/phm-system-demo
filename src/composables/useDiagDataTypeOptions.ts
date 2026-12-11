import { onMounted } from 'vue'

import type { DiagDataTypeTreeItem } from '@/apis/diagDataTypes/diagDataTypeApi'
import { useDiagDataTypeStore } from '@/stores/diagDataTypes'

export interface DiagDataTypeOption {
  label: string
  value: string
}

// 진단타입(DIAG_TYPE) / 데이터타입(DATA_TYPE) 트리를 셀렉트 옵션/라벨로 제공.
// 캐시/dedupe는 useDiagDataTypeStore가 담당하고, 여기서는 옵션/라벨 변환만 한다.
// 값은 코드(diagTypeCode/sensorTypeCode)를 사용한다.
export function useDiagDataTypeOptions() {
  const store = useDiagDataTypeStore()

  onMounted(() => {
    store.load()
  })

  function toOptions(nodes: DiagDataTypeTreeItem[]): DiagDataTypeOption[] {
    return nodes
      .filter((node) => node.isUse !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((node) => ({ label: node.name ?? node.code ?? '', value: node.code ?? '' }))
  }

  // dataTypeOptions와 호출 방식을 맞추기 위해 computed가 아닌 함수로 제공한다.
  // (인자는 없지만 template에서 호출해도 반응형 추적은 유지된다.)
  function diagTypeOptions(): DiagDataTypeOption[] {
    return toOptions(store.nodesByType['DIAG_TYPE'] ?? [])
  }

  // 선택된 진단타입 코드(parentCodes)에 속한 데이터타입만 반환한다. 비거나 미지정이면 전체.
  function dataTypeOptions(parentCodes?: string[]): DiagDataTypeOption[] {
    const codes = parentCodes ?? []
    const parentIds = (store.nodesByType['DIAG_TYPE'] ?? [])
      .filter((node) => node.code !== undefined && codes.includes(node.code))
      .map((node) => node.id)

    const dataTypes = (store.nodesByType['DATA_TYPE'] ?? []).filter(
      (node) =>
        codes.length === 0 || (node.parentId !== undefined && parentIds.includes(node.parentId)),
    )

    return toOptions(dataTypes)
  }

  // 데이터타입 코드 → id 목록. 코드가 아니라 id(info_diag_data_type.id)를 받는 API용.
  function toDataTypeIds(codes: string[]): number[] {
    if (codes.length === 0) return []

    return (store.nodesByType['DATA_TYPE'] ?? [])
      .filter((node) => node.code !== undefined && codes.includes(node.code))
      .map((node) => node.id)
      .filter((id): id is number => id !== undefined)
  }

  // 코드 → 명칭 (목록 셀 등 표시용). 진단/데이터타입 전체에서 찾는다.
  function getLabel(code: string): string {
    for (const nodes of Object.values(store.nodesByType)) {
      const found = nodes.find((node) => node.code === code)
      if (found) return found.name ?? found.code ?? code
    }
    return code
  }

  return { diagTypeOptions, dataTypeOptions, toDataTypeIds, getLabel }
}
