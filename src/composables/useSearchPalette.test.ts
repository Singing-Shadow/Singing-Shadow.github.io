import { beforeEach, describe, expect, it } from 'vitest'

import {
  RECENT_SEARCH_KEY,
  resetSearchPaletteForTests,
  useSearchPalette,
} from '@/composables/useSearchPalette'

describe('useSearchPalette', () => {
  beforeEach(() => resetSearchPaletteForTests())

  it('opens, closes and resets the query', () => {
    const palette = useSearchPalette()
    palette.open('MiyU')
    expect(palette.isOpen.value).toBe(true)
    expect(palette.query.value).toBe('MiyU')
    palette.close()
    expect(palette.isOpen.value).toBe(false)
    expect(palette.query.value).toBe('')
  })

  it('toggles open state', () => {
    const palette = useSearchPalette()
    palette.toggle()
    expect(palette.isOpen.value).toBe(true)
    palette.toggle()
    expect(palette.isOpen.value).toBe(false)
  })

  it('remembers recent searches with deduplication and a limit', () => {
    const palette = useSearchPalette()
    ;['a', 'b', 'a', 'c', 'd', 'e', 'f'].forEach((term) => palette.remember(term))
    expect(palette.recentSearches.value).toEqual(['f', 'e', 'd', 'c', 'a'])
    expect(JSON.parse(window.localStorage.getItem(RECENT_SEARCH_KEY) ?? '[]')).toHaveLength(5)
  })

  it('ignores empty searches', () => {
    const palette = useSearchPalette()
    palette.remember('   ')
    expect(palette.recentSearches.value).toHaveLength(0)
  })

  it('removes and clears recent searches', () => {
    const palette = useSearchPalette()
    palette.remember('Arcaea')
    palette.remember('MiyU')
    palette.removeRecent('Arcaea')
    expect(palette.recentSearches.value).toEqual(['MiyU'])
    palette.clearRecent()
    expect(palette.recentSearches.value).toHaveLength(0)
  })

  it('reads persisted recent searches', () => {
    window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(['a', 42, 'b']))
    resetSearchPaletteForTests()
    const palette = useSearchPalette()
    palette.open()
    expect(palette.recentSearches.value).toEqual([])
  })
})
