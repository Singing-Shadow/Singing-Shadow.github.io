import { ref } from 'vue'

import type { ViewMode } from '@/data/types'

export const VIEW_KEY = 'pising:view:v1'

function readView(): ViewMode {
  if (typeof window === 'undefined') return 'grid'
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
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
    setView(view.value === 'grid' ? 'list' : 'grid')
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
