import { reactive } from 'vue'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: number
  variant: ToastVariant
  title: string
  text?: string
}

export interface ToastOptions {
  title?: string
  text?: string
  duration?: number
}

const defaultTitleByVariant: Record<ToastVariant, string> = {
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  info: 'Info',
}

export const toastItems = reactive<ToastItem[]>([])

let _id = 0

export function removeToast(id: number): void {
  const idx = toastItems.findIndex((t) => t.id === id)
  if (idx !== -1) toastItems.splice(idx, 1)
}

function add(variant: ToastVariant, options: ToastOptions): void {
  const id = _id++
  toastItems.push({
    id,
    variant,
    title: options.title ?? defaultTitleByVariant[variant],
    text: options.text,
  })
  setTimeout(() => removeToast(id), options.duration ?? 3000)
}

export const toast = {
  success: (text?: string, options?: Omit<ToastOptions, 'text'>) =>
    add('success', { text, ...options }),

  error: (text?: string, options?: Omit<ToastOptions, 'text'>) =>
    add('error', { text, ...options }),

  warning: (text?: string, options?: Omit<ToastOptions, 'text'>) =>
    add('warning', { text, ...options }),

  info: (text?: string, options?: Omit<ToastOptions, 'text'>) => add('info', { text, ...options }),
}
