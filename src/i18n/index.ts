import { createI18n } from 'vue-i18n'

import { getStorageItem, setStorageItem, STORAGE_KEYS } from '@/utils/storage'

import { fallbackMessages } from './fallbackMessages'
import { type AppLocale, type AppLocaleMessages, supportedLocales } from './locales'
import {
  fetchAndCacheMessages,
  getCachedMessages,
  invalidateCachedMessages,
  isCacheFresh,
} from './messageCache'

export type { AppLocale } from './locales'
export { supportedLocales } from './locales'

const DEFAULT_LOCALE: AppLocale = 'ko'

// 저장값으로 들어온 locale 문자열을 앱 지원 언어로 정규화한다.
export function normalizeLocale(value?: string | null): AppLocale {
  if (!value) {
    return DEFAULT_LOCALE
  }

  const normalizedValue = value.toLowerCase()
  const matchedLocale = supportedLocales.find(
    (locale) => locale === normalizedValue || normalizedValue.startsWith(`${locale}-`),
  )

  return matchedLocale ?? DEFAULT_LOCALE
}

// localStorage에 저장된 사용자의 마지막 언어를 읽어온다.
function getStoredLocale(): AppLocale {
  const storedLocale = getStorageItem(STORAGE_KEYS.locale)

  return storedLocale ? normalizeLocale(storedLocale) : DEFAULT_LOCALE
}

// html lang 속성을 현재 언어에 맞춰 갱신한다.
function setDocumentLanguage(locale: AppLocale): void {
  document.documentElement.lang = locale
}

export const i18n = createI18n({
  legacy: false,
  locale: DEFAULT_LOCALE,
  fallbackLocale: DEFAULT_LOCALE,
  flatJson: true,
  messages: fallbackMessages,
})

// fallback 위에 서버 메시지를 머지해 화면에 적용한다.
function applyMessages(locale: AppLocale, messages: AppLocaleMessages): void {
  const mergedMessages: AppLocaleMessages = {
    ...fallbackMessages[locale],
    ...messages,
  }

  i18n.global.setLocaleMessage(locale, mergedMessages)
}

// 캐시가 있으면 동기적으로 화면에 적용한다. 적용 여부를 반환한다.
function primeFromCache(locale: AppLocale): boolean {
  const cached = getCachedMessages(locale)
  if (!cached) {
    return false
  }

  applyMessages(locale, cached)
  return true
}

// 서버 최신값으로 캐시와 화면을 갱신한다.
async function revalidateMessages(locale: AppLocale): Promise<void> {
  try {
    const remoteMessages = await fetchAndCacheMessages(locale)
    applyMessages(locale, remoteMessages)
  } catch {
    // 재검증 실패는 무시한다. 이미 적용된 캐시(또는 createI18n의 fallback) 메시지를 그대로 유지한다.
  }
}

// 캐시가 있으면 즉시 적용(stale)하고, 서버 최신값으로 갱신(revalidate)한다.
// 단, TTL 이내로 신선한 캐시면 재검증(네트워크)을 생략한다.
async function loadLocaleMessages(locale: AppLocale): Promise<void> {
  const hadCache = primeFromCache(locale)
  if (hadCache && isCacheFresh(locale)) {
    return
  }

  await revalidateMessages(locale)
}

// 현재 언어를 바꾸고 저장소 및 html lang 값도 함께 맞춘다.
export async function setLocale(locale: AppLocale): Promise<void> {
  const hadCache = primeFromCache(locale)

  // 캐시가 있으면 네트워크를 기다리지 않고 즉시 전환한다.
  i18n.global.locale.value = locale
  setStorageItem(STORAGE_KEYS.locale, locale)
  setDocumentLanguage(locale)

  // TTL 이내로 신선한 캐시면 재검증(네트워크)을 생략한다.
  if (hadCache && isCacheFresh(locale)) {
    return
  }

  const revalidate = revalidateMessages(locale)
  // 캐시가 없으면 첫 로드를 기다려 기존 동작(로드 후 전환)을 유지한다.
  if (!hadCache) {
    await revalidate
  }
}

// 앱 시작 시 초기 언어를 결정한다. 미인증(로그인 화면)에서는 localStorage의
// 마지막 선택값(없으면 기본 언어)을 쓰고, 로그인 이후에는 서버 user.language가 우선한다.
export function initializeI18n(): void {
  const locale = getStoredLocale()

  i18n.global.locale.value = locale
  setStorageItem(STORAGE_KEYS.locale, locale)
  setDocumentLanguage(locale)

  loadLocaleMessages(locale)
}

// 관리자 화면에서 다국어를 수정/삭제한 뒤 호출한다.
// 모든 언어 캐시를 비우고 현재 언어를 서버에서 다시 로드한다.
export async function refreshLocaleMessages(): Promise<void> {
  for (const locale of supportedLocales) {
    invalidateCachedMessages(locale)
  }

  await loadLocaleMessages(normalizeLocale(i18n.global.locale.value))
}
