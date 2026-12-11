import { ref } from 'vue'

import { downloadFile } from '@/apis/files/fileApi'
import { callApi } from '@/utils/api/callApi'
import { saveBlob } from '@/utils/file'

export interface DownloadTarget {
  fileId: number
  fileName: string
}

/**
 * 파일 다운로드 + 로딩 상태 관리를 묶은 composable.
 *
 * - `downloadOne` / `downloadMany`로 호출하면 `downloadFile` API 호출 → 브라우저 저장(`saveBlob`)까지 일괄 처리한다.
 * - 진행 중에는 `downloading` 이 `true`로 잡혀 버튼 중복 클릭 차단에 사용할 수 있다.
 * - 개별 실패는 에러 토스트로 알리고 나머지는 계속 진행한다.
 */
export function useFileDownload() {
  const downloading = ref(false)

  async function downloadOne(target: DownloadTarget): Promise<boolean> {
    const fallbackName = target.fileName || `file-${target.fileId}`
    const blob = await callApi(() => downloadFile(target.fileId), {
      errorToast: { text: `${fallbackName} 다운로드에 실패했습니다.` },
    })
    if (!blob) return false

    saveBlob(blob, fallbackName)
    return true
  }

  async function downloadMany(targets: DownloadTarget[]): Promise<void> {
    if (!targets.length) return

    downloading.value = true
    try {
      for (const target of targets) {
        await downloadOne(target)
      }
    } finally {
      downloading.value = false
    }
  }

  return { downloading, downloadOne, downloadMany }
}
