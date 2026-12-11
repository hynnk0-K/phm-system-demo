import { computed, type ComputedRef, onMounted, type Ref, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { CodeResponse } from '@/apis/system/codesApi'
import { useCodeGroupStore } from '@/stores/codeGroups'

export interface CodeOption {
  label: string
  value: string
}

interface UseCodeOptionsReturn {
  options: ComputedRef<CodeOption[]>
  loading: Ref<boolean>
  // 캐시를 무시하고 강제로 다시 불러온다 (공통코드 수정 후 등).
  reload: () => Promise<void>
  // 코드값 → 라벨 변환 (목록 셀 등 표시용)
  getLabel: (value: string) => string
}

// 공통코드 그룹을 드롭다운 옵션으로 변환하는 공통 composable.
// 캐시/dedupe는 useCodeGroupStore가 담당하고, 여기서는 vue-i18n 라벨 변환만 한다.
// 라벨은 코드의 i18nCode를 번역한 값(없으면 코드값)을 쓰며, 언어 전환 시 자동 재계산된다.
export function useCodeOptions(groupCode: string): UseCodeOptionsReturn {
  const { t, te } = useI18n()
  const store = useCodeGroupStore()
  const loading = ref(false)

  function resolveLabel(code: CodeResponse): string {
    return code.i18nCode && te(code.i18nCode) ? t(code.i18nCode) : code.code
  }

  const options = computed<CodeOption[]>(() =>
    [...store.getCodes(groupCode)]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((code) => ({ value: code.code, label: resolveLabel(code) })),
  )

  function getLabel(value: string): string {
    const matched = store.getCodes(groupCode).find((code) => code.code === value)

    return matched ? resolveLabel(matched) : value
  }

  async function reload(): Promise<void> {
    loading.value = true
    try {
      await store.loadGroup(groupCode, true)
    } finally {
      loading.value = false
    }
  }

  onMounted(async () => {
    loading.value = true
    try {
      await store.loadGroup(groupCode)
    } finally {
      loading.value = false
    }
  })

  return { options, loading, reload, getLabel }
}
