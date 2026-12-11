export const STORAGE_KEYS = {
  locale: 'phm-locale',
  rememberedEmpNo: 'phm-remembered-emp-no',
  hasSession: 'phm-has-session',
}

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]

export function getStorageItem(key: StorageKey): string | null {
  return window.localStorage.getItem(key)
}

export function setStorageItem(key: StorageKey, value: string): void {
  window.localStorage.setItem(key, value)
}

export function removeStorageItem(key: StorageKey): void {
  window.localStorage.removeItem(key)
}
