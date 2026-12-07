import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, vi } from 'vitest'

import { resetFavoritesForTests } from '@/composables/useFavorites'
import { resetScrollLockForTests } from '@/composables/useBodyScrollLock'
import { resetSearchPaletteForTests } from '@/composables/useSearchPalette'
import { resetThemeForTests } from '@/composables/useTheme'
import { resetToastsForTests } from '@/composables/useToast'
import { resetViewModeForTests } from '@/composables/useViewMode'

enableAutoUnmount(afterEach)

class MockIntersectionObserver implements IntersectionObserver {
  readonly root = null
  readonly rootMargin = ''
  readonly thresholds = []
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
  takeRecords = vi.fn(() => [])
}

Object.defineProperty(window, 'IntersectionObserver', {
  writable: true,
  configurable: true,
  value: MockIntersectionObserver,
})

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

Object.defineProperty(window, 'scrollTo', {
  writable: true,
  configurable: true,
  value: vi.fn(),
})

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  writable: true,
  configurable: true,
  value: vi.fn(),
})

Object.defineProperty(navigator, 'clipboard', {
  writable: true,
  configurable: true,
  value: { writeText: vi.fn().mockResolvedValue(undefined) },
})

Object.defineProperty(navigator, 'share', {
  writable: true,
  configurable: true,
  value: undefined,
})

Object.defineProperty(URL, 'createObjectURL', {
  writable: true,
  configurable: true,
  value: vi.fn(() => 'blob:test'),
})
Object.defineProperty(URL, 'revokeObjectURL', {
  writable: true,
  configurable: true,
  value: vi.fn(),
})

class MemoryStorage implements Storage {
  private data = new Map<string, string>()

  get length(): number {
    return this.data.size
  }

  clear(): void {
    this.data.clear()
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null
  }

  removeItem(key: string): void {
    this.data.delete(key)
  }

  setItem(key: string, value: string): void {
    this.data.set(key, String(value))
  }
}

const memoryStorage = new MemoryStorage()
Object.defineProperty(window, 'localStorage', {
  writable: true,
  configurable: true,
  value: memoryStorage,
})
Object.defineProperty(globalThis, 'localStorage', {
  writable: true,
  configurable: true,
  value: memoryStorage,
})

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
  resetFavoritesForTests()
  resetSearchPaletteForTests()
  resetThemeForTests()
  resetToastsForTests()
  resetViewModeForTests()
  resetScrollLockForTests()
  document.documentElement.dataset.theme = 'light'
  document.body.style.overflow = ''
  document.body.innerHTML = ''
})
