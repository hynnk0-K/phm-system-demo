import { onBeforeUnmount } from 'vue'

// number key 기준으로 Blob을 한 번만 받아 ObjectURL을 캐싱
type FileObjectUrlLoader = () => Promise<Blob | undefined>

export function useFileObjectUrlCache() {
  const urls = new Map<number, string>()
  const pendingUrls = new Map<number, Promise<string | undefined>>()
  // clearObjectUrls 호출 시 증가 — in-flight 결과가 stale인지 판단
  let generation = 0

  async function getObjectUrl(
    cacheKey: number,
    loadFile: FileObjectUrlLoader,
  ): Promise<string | undefined> {
    const cachedUrl = urls.get(cacheKey)
    if (cachedUrl) {
      return cachedUrl
    }

    const pendingUrl = pendingUrls.get(cacheKey)
    if (pendingUrl) {
      return pendingUrl
    }

    const nextUrl = loadAndCacheObjectUrl(cacheKey, loadFile)
    pendingUrls.set(cacheKey, nextUrl)

    return nextUrl
  }

  async function loadAndCacheObjectUrl(
    cacheKey: number,
    loadFile: FileObjectUrlLoader,
  ): Promise<string | undefined> {
    const requestedGeneration = generation

    try {
      const blob = await loadFile()
      if (!blob) {
        return undefined
      }

      // clearObjectUrls 이후 도착한 stale 결과면 폐기
      if (requestedGeneration !== generation) {
        return undefined
      }

      const cachedUrl = urls.get(cacheKey)
      if (cachedUrl) {
        return cachedUrl
      }

      const objectUrl = URL.createObjectURL(blob)
      urls.set(cacheKey, objectUrl)

      return objectUrl
    } finally {
      pendingUrls.delete(cacheKey)
    }
  }

  // 동기 캐시 조회 — 히트면 즉시 ObjectURL 반환, 미스면 undefined (스켈레톤/재요청 생략 판단용)
  function peekObjectUrl(cacheKey: number): string | undefined {
    return urls.get(cacheKey)
  }

  function revokeObjectUrl(cacheKey: number): void {
    const url = urls.get(cacheKey)
    if (url) {
      URL.revokeObjectURL(url)
      urls.delete(cacheKey)
    }
    pendingUrls.delete(cacheKey)
  }

  // 지정한 key 외 모두 revoke. items 목록이 바뀌어 제거된 항목만 즉시 해제할 때 사용
  function revokeExcept(validCacheKeys: Iterable<number>): void {
    const valid = new Set(validCacheKeys)
    for (const cacheKey of [...urls.keys()]) {
      if (!valid.has(cacheKey)) {
        revokeObjectUrl(cacheKey)
      }
    }
  }

  function clearObjectUrls(): void {
    generation += 1

    for (const objectUrl of urls.values()) {
      URL.revokeObjectURL(objectUrl)
    }

    urls.clear()
    pendingUrls.clear()
  }

  onBeforeUnmount(clearObjectUrls)

  return {
    clearObjectUrls,
    getObjectUrl,
    peekObjectUrl,
    revokeExcept,
    revokeObjectUrl,
  }
}
