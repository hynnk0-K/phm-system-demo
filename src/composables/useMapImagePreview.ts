import { ref, watch } from 'vue'

import { downloadFile } from '@/apis/files/fileApi'
import { useFileObjectUrlCache } from '@/composables/useFileObjectUrlCache'
import { callApi } from '@/utils/api/callApi'

interface MapImageFile {
  fileId?: number
}

/**
 * 도면 이미지 파일(fileId) → 화면 표시용 ObjectURL 변환.
 * - 도면 목록이 바뀌면 더 이상 쓰지 않는 ObjectURL을 해제한다.
 * - 이미 받아둔 이미지는 캐시에서 즉시 표시해 도면 전환 시 깜빡이지 않는다.
 * - 늦게 도착한 이전 요청 결과는 버린다.
 */
export function useMapImagePreview(source: {
  images: () => MapImageFile[]
  fileId: () => number | undefined
}) {
  const previewUrl = ref<string>()
  const previewLoading = ref(false)
  const { getObjectUrl, peekObjectUrl, revokeExcept } = useFileObjectUrlCache()

  // 늦게 도착한 이전 요청을 버리기 위한 순번
  let requestSequence = 0

  watch(source.images, (images) => {
    revokeExcept(images.map((image) => image.fileId).filter(isFileId))
  })

  watch(source.fileId, applyFileId, { immediate: true })

  async function applyFileId(fileId: number | undefined): Promise<void> {
    requestSequence += 1
    const sequence = requestSequence

    if (!fileId) {
      previewUrl.value = undefined
      previewLoading.value = false
      return
    }

    // 캐시 히트면 스켈레톤 없이 즉시 표시
    const cachedUrl = peekObjectUrl(fileId)
    if (cachedUrl) {
      previewUrl.value = cachedUrl
      previewLoading.value = false
      return
    }

    previewUrl.value = undefined
    previewLoading.value = true
    const objectUrl = await getObjectUrl(fileId, () =>
      callApi(() => downloadFile(fileId), { errorToast: false }),
    )

    if (sequence !== requestSequence) return

    previewLoading.value = false
    previewUrl.value = objectUrl
  }

  return { previewUrl, previewLoading }
}

function isFileId(value: number | undefined): value is number {
  return value !== undefined
}
