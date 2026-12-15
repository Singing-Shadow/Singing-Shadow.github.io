import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  applyFontPreset,
  DEFAULT_DISPLAY_FONT,
  DEFAULT_UI_FONT,
  DISPLAY_FONT_KEY,
  FONT_OPTIONS,
  FONT_PRESETS,
  resetFontsForTests,
  setDisplayFont,
  setUiFont,
  UI_FONT_KEY,
  useFont,
} from '@/composables/useFont'

describe('useFont', () => {
  beforeEach(() => {
    resetFontsForTests()
    window.localStorage.clear()
  })

  it('defaults to modern sans for both roles', () => {
    expect(DEFAULT_UI_FONT).toBe('sans')
    expect(DEFAULT_DISPLAY_FONT).toBe('sans')
    expect(document.documentElement.dataset.fontUi).toBe('sans')
    expect(document.documentElement.dataset.fontDisplay).toBe('sans')
  })

  it('offers six independent font families', () => {
    expect(FONT_OPTIONS.map((option) => option.value)).toEqual([
      'sans',
      'serif',
      'kai',
      'round',
      'mono',
      'latin',
    ])
    expect(FONT_PRESETS.some((preset) => preset.ui === 'kai' && preset.display === 'latin')).toBe(
      false,
    )
  })

  it('sets heading and body fonts independently and persists them', async () => {
    setDisplayFont('latin')
    setUiFont('serif')
    await nextTick()
    expect(document.documentElement.dataset.fontDisplay).toBe('latin')
    expect(document.documentElement.dataset.fontUi).toBe('serif')
    expect(window.localStorage.getItem(DISPLAY_FONT_KEY)).toBe('latin')
    expect(window.localStorage.getItem(UI_FONT_KEY)).toBe('serif')
  })

  it('applies presets and exposes the active preset', async () => {
    const preset = FONT_PRESETS.find((item) => item.id === 'handbook')!
    applyFontPreset(preset)
    await nextTick()
    const { activePreset, uiFont, displayFont } = useFont()
    expect(uiFont.value).toBe('kai')
    expect(displayFont.value).toBe('kai')
    expect(activePreset.value).toBe('handbook')
  })

  it('marks mixed pairings as custom', async () => {
    setUiFont('round')
    setDisplayFont('latin')
    await nextTick()
    expect(useFont().activePreset.value).toBeUndefined()
  })

  it('responds to storage events from other tabs', async () => {
    window.dispatchEvent(new StorageEvent('storage', { key: UI_FONT_KEY, newValue: 'mono' }))
    window.dispatchEvent(new StorageEvent('storage', { key: DISPLAY_FONT_KEY, newValue: 'kai' }))
    await nextTick()
    expect(useFont().uiFont.value).toBe('mono')
    expect(useFont().displayFont.value).toBe('kai')
    expect(document.documentElement.dataset.fontUi).toBe('mono')
    expect(document.documentElement.dataset.fontDisplay).toBe('kai')
  })
})
