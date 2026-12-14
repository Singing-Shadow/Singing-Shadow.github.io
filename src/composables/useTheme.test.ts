import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  cycleTheme,
  DEFAULT_THEME,
  resetThemeForTests,
  setTheme,
  THEME_KEY,
  THEME_LABELS,
  THEME_META,
  THEME_ORDER,
  useTheme,
} from '@/composables/useTheme'

describe('useTheme', () => {
  beforeEach(() => {
    resetThemeForTests()
    window.localStorage.clear()
  })

  it('defaults to the sakura theme', async () => {
    const { preference } = useTheme()
    expect(DEFAULT_THEME).toBe('sakura')
    expect(preference.value).toBe('sakura')
    expect(document.documentElement.dataset.theme).toBe('sakura')
    expect(document.documentElement.style.colorScheme).toBe('light')
    expect(THEME_META.sakura.label).toBe('樱花粉')
  })

  it('applies a dark theme and persists it', async () => {
    setTheme('dark')
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark')
  })

  it('applies the sakura theme as a light color scheme', async () => {
    const meta = document.createElement('meta')
    meta.id = 'theme-color-meta'
    document.head.appendChild(meta)
    setTheme('dark')
    await nextTick()
    setTheme('sakura')
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('sakura')
    expect(document.documentElement.style.colorScheme).toBe('light')
    expect(meta.getAttribute('content')).toBe('#fff8f5')
    expect(window.localStorage.getItem(THEME_KEY)).toBe('sakura')
    meta.remove()
  })

  it('supports every palette in the theme order', async () => {
    expect(THEME_ORDER).toHaveLength(9)
    expect(THEME_ORDER[0]).toBe('sakura')
    for (const theme of THEME_ORDER) {
      if (theme === 'system') continue
      setTheme(theme)
      await nextTick()
      expect(document.documentElement.dataset.theme).toBe(theme)
      expect(document.documentElement.style.colorScheme).toBe(
        THEME_META[theme].dark ? 'dark' : 'light',
      )
    }
  })

  it('cycles through the theme order', async () => {
    const { preference } = useTheme()
    expect(preference.value).toBe('sakura')
    expect(cycleTheme()).toBe('light')
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(cycleTheme()).toBe('ocean')
    expect(cycleTheme()).toBe('matcha')
  })

  it('falls back to sakura for invalid stored values', () => {
    window.localStorage.setItem(THEME_KEY, 'neon')
    const { preference } = useTheme()
    expect(preference.value).toBe('sakura')
  })

  it('responds to storage events from other tabs', async () => {
    const { preference } = useTheme()
    window.localStorage.setItem(THEME_KEY, 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY, newValue: 'dark' }))
    await nextTick()
    expect(preference.value).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('exposes readable labels for every theme and system', () => {
    expect(THEME_LABELS).toEqual({
      sakura: '樱花粉',
      light: '晴空',
      ocean: '海盐',
      matcha: '抹茶',
      lavender: '暮紫',
      sunset: '落日',
      paper: '墨纸',
      dark: '深夜',
      system: '跟随系统',
    })
  })
})
