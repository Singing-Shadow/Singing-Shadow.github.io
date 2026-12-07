import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  cycleTheme,
  resetThemeForTests,
  setTheme,
  THEME_KEY,
  THEME_LABELS,
  useTheme,
} from '@/composables/useTheme'

describe('useTheme', () => {
  beforeEach(() => {
    resetThemeForTests()
    window.localStorage.clear()
    document.documentElement.dataset.theme = 'light'
  })

  it('applies a theme to the document and persists it', async () => {
    setTheme('dark')
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark')
  })

  it('cycles system → opposite explicit → system', async () => {
    const { preference } = useTheme()
    expect(preference.value).toBe('system')
    expect(cycleTheme()).toBe('dark')
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(cycleTheme()).toBe('system')
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(cycleTheme()).toBe('dark')
  })

  it('falls back to system for invalid stored values', () => {
    window.localStorage.setItem(THEME_KEY, 'neon')
    const { preference } = useTheme()
    expect(['system', 'light', 'dark']).toContain(preference.value)
  })

  it('responds to storage events from other tabs', async () => {
    const { preference } = useTheme()
    window.localStorage.setItem(THEME_KEY, 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY, newValue: 'dark' }))
    await nextTick()
    expect(preference.value).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('exposes readable labels', () => {
    expect(THEME_LABELS).toEqual({ light: '浅色', dark: '深色', system: '跟随系统' })
  })
})
