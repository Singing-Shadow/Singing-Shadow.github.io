import { ref } from 'vue'

import type { ViewMode } from '@/data/types'

export const VIEW_KEY = 'pising:view:v1'

function readView(): ViewMode {
  if (typeof window === 'undefined') return 'grid'
  try {
    const saved = window.localStorage.getItem(VIEW_KEY)
    return saved === 'list' || saved === 'text' ? saved : 'grid'
  } catch {
    return 'grid'
  }
}

const view = ref<ViewMode>(readView())

export function useViewMode() {
  function setView(next: ViewMode): void {
    view.value = next
    try {
      window.localStorage.setItem(VIEW_KEY, next)
    } catch {
      // no-op
    }
  }

  function toggleView(): void {
    const order: ViewMode[] = ['grid', 'list', 'text']
    const next = order[(order.indexOf(view.value) + 1) % order.length] as ViewMode
    setView(next)
  }

  return { view, setView, toggleView }
}

export function resetViewModeForTests(): void {
  view.value = 'grid'
  try {
    window.localStorage.removeItem(VIEW_KEY)
  } catch {
    // no-op
  }
}
