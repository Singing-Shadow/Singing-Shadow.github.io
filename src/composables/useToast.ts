import { ref } from 'vue'

export type ToastTone = 'default' | 'success' | 'rose'

export interface ToastAction {
  label: string
  run: () => void
}

export interface ToastItem {
  id: number
  message: string
  tone: ToastTone
  action?: ToastAction
}

export const TOAST_DURATION = 3200
const toasts = ref<ToastItem[]>([])
const timers = new Map<number, number>()
let nextId = 1

export function dismissToast(id: number): void {
  const timer = timers.get(id)
  if (timer !== undefined) {
    window.clearTimeout(timer)
    timers.delete(id)
  }
  toasts.value = toasts.value.filter((toast) => toast.id !== id)
}

export interface ToastOptions {
  tone?: ToastTone
  action?: ToastAction
  duration?: number
}

export function pushToast(message: string, options: ToastOptions = {}): number {
  const id = nextId++
  const toast: ToastItem = { id, message, tone: options.tone ?? 'default' }
  if (options.action) toast.action = options.action
  toasts.value = [...toasts.value.slice(-2), toast]
  const duration = options.duration ?? (options.action ? 5200 : TOAST_DURATION)
  const timer = window.setTimeout(() => dismissToast(id), duration)
  timers.set(id, timer)
  return id
}

export function useToast() {
  return { toasts, pushToast, dismissToast }
}

export function resetToastsForTests(): void {
  timers.forEach((timer) => window.clearTimeout(timer))
  timers.clear()
  toasts.value = []
  nextId = 1
}
