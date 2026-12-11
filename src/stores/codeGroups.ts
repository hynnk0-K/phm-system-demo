import { defineStore } from 'pinia'
import { ref } from 'vue'

import { type CodeResponse, getCodeListByGroupCode } from '@/apis/system/codesApi'
import { callApi } from '@/utils/api/callApi'

// 그룹코드별 공통코드 목록을 앱 전역에서 공유하는 캐시 store.
// 공통코드는 거의 바뀌지 않으므로 그룹 단위로 한 번만 불러와 공유한다.
export const useCodeGroupStore = defineStore('code-group', () => {
  const codesByGroup = ref<Record<string, CodeResponse[]>>({})

  // 로드 완료/진행 중 추적 (UI 상태가 아니므로 reactive로 두지 않는다)
  const loadedGroups = new Set<string>()
  const loadingPromises = new Map<string, Promise<void>>()

  function getCodes(groupCode: string): CodeResponse[] {
    return codesByGroup.value[groupCode] ?? []
  }

  async function loadGroup(groupCode: string, force = false): Promise<void> {
    if (!force && loadedGroups.has(groupCode)) {
      return
    }

    // 진행 중인 요청이 있으면 재요청하지 않고 그 결과를 공유한다.
    const existing = loadingPromises.get(groupCode)
    if (!force && existing) {
      return existing
    }

    const promise = (async () => {
      const result = await callApi(() => getCodeListByGroupCode(groupCode), {
        errorToast: { text: '공통코드를 불러오지 못했습니다.' },
      })

      if (result) {
        codesByGroup.value = {
          ...codesByGroup.value,
          [groupCode]: result.filter((code) => code.isUse !== false),
        }
        loadedGroups.add(groupCode)
      }
    })().finally(() => {
      loadingPromises.delete(groupCode)
    })

    loadingPromises.set(groupCode, promise)

    return promise
  }

  // 공통코드가 수정/삭제되면 캐시를 비워 다음 사용 시 다시 불러오게 한다.
  // groupCode를 주면 해당 그룹만, 생략하면 전체를 무효화한다.
  function invalidate(groupCode?: string): void {
    if (groupCode === undefined) {
      loadedGroups.clear()
      loadingPromises.clear()
      codesByGroup.value = {}
      return
    }

    loadedGroups.delete(groupCode)
    loadingPromises.delete(groupCode)

    const next = { ...codesByGroup.value }
    delete next[groupCode]
    codesByGroup.value = next
  }

  return {
    codesByGroup,
    getCodes,
    invalidate,
    loadGroup,
  }
})
