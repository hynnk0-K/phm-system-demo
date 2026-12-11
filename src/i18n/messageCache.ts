// 다국어 메시지 SWR + TTL 캐시.
// - 메모리 캐시: 세션 동안 재호출/언어 토글 시 네트워크 생략
// - localStorage 캐시: 새로고침 후에도 즉시 화면을 그릴 수 있게 영속화
// - TTL: TTL 이내면 재검증(네트워크) 생략 → 새로고침마다 조회/시작 시 중복 호출 제거
// - in-flight 맵: 같은 언어 동시 요청을 하나로 합침
import { getSystemLanguageMessages } from '@/apis/system/systemApi'

import type { AppLocale, AppLocaleMessages } from './locales'

const STORAGE_PREFIX = 'phm-i18n-messages-'

// 이 기간 내 새로고침은 네트워크 재검증을 생략한다(캐시만 사용). 필요 시 조정.
const TTL_MS = 5 * 60 * 1000

interface CacheEntry {
  messages: AppLocaleMessages
  savedAt: number
}

const memoryCache = new Map<AppLocale, CacheEntry>()
const inFlight = new Map<AppLocale, Promise<AppLocaleMessages>>()

function storageKey(locale: AppLocale): string {
  return `${STORAGE_PREFIX}${locale}`
}

function isValidEntry(value: unknown): value is CacheEntry {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as CacheEntry).savedAt === 'number' &&
    typeof (value as CacheEntry).messages === 'object' &&
    (value as CacheEntry).messages !== null
  )
}

// 메모리 → localStorage 순으로 캐시 엔트리를 읽는다. 손상/구버전 포맷은 폐기.
function readEntry(locale: AppLocale): CacheEntry | null {
  const cached = memoryCache.get(locale)
  if (cached) {
    return cached
  }

  const raw = window.localStorage.getItem(storageKey(locale))
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isValidEntry(parsed)) {
      window.localStorage.removeItem(storageKey(locale))
      return null
    }

    memoryCache.set(locale, parsed)
    return parsed
  } catch {
    window.localStorage.removeItem(storageKey(locale))
    return null
  }
}

// 캐시된 메시지를 읽는다(신선도 무관, 즉시 표시용). 없으면 null.
export function getCachedMessages(locale: AppLocale): AppLocaleMessages | null {
  return readEntry(locale)?.messages ?? null
}

// 캐시가 TTL 이내로 신선한가? 신선하면 재검증(네트워크)을 생략한다.
export function isCacheFresh(locale: AppLocale): boolean {
  const entry = readEntry(locale)
  if (!entry) {
    return false
  }

  return Date.now() - entry.savedAt < TTL_MS
}

// 메모리와 localStorage 양쪽에 캐시를 기록한다(저장 시점 포함).
function setCachedMessages(locale: AppLocale, messages: AppLocaleMessages): void {
  const entry: CacheEntry = { messages, savedAt: Date.now() }
  memoryCache.set(locale, entry)
  try {
    window.localStorage.setItem(storageKey(locale), JSON.stringify(entry))
  } catch {
    // 용량 초과 등 저장 실패는 무시한다(메모리 캐시는 유지됨).
  }
}

// 특정 언어의 캐시를 모두 비운다. 관리자 화면에서 다국어 수정/삭제 후 호출한다.
export function invalidateCachedMessages(locale: AppLocale): void {
  memoryCache.delete(locale)
  inFlight.delete(locale)
  window.localStorage.removeItem(storageKey(locale))
}

// 서버에서 최신 메시지를 가져온다. 같은 언어 동시 요청은 하나로 합치고,
// 성공 시 캐시에 기록한다(SWR의 revalidate 단계).
export function fetchAndCacheMessages(locale: AppLocale): Promise<AppLocaleMessages> {
  const existing = inFlight.get(locale)
  if (existing) {
    return existing
  }

  const promise = getSystemLanguageMessages(locale)
    .then((messages) => {
      setCachedMessages(locale, messages)
      return messages
    })
    .finally(() => {
      inFlight.delete(locale)
    })

  inFlight.set(locale, promise)
  return promise
}
