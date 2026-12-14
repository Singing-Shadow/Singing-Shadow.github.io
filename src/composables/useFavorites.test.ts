import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import { FAVORITES_KEY, resetFavoritesForTests, useFavorites } from '@/composables/useFavorites'

describe('useFavorites', () => {
  beforeEach(() => resetFavoritesForTests())

  it('toggles favorites and persists them', () => {
    const favorites = useFavorites()
    expect(favorites.count.value).toBe(0)
    expect(favorites.toggle(16)).toBe(true)
    expect(favorites.isFavorite(16)).toBe(true)
    expect(favorites.count.value).toBe(1)
    expect(favorites.ids.value.has(16)).toBe(true)

    const stored = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? '[]')
    expect(stored[0].id).toBe(16)

    expect(favorites.toggle(16)).toBe(false)
    expect(favorites.isFavorite(16)).toBe(false)
    expect(favorites.count.value).toBe(0)
  })

  it('puts newly added entries first and keeps timestamps', () => {
    const favorites = useFavorites()
    favorites.toggle(1)
    favorites.toggle(2)
    expect(favorites.entries.value.map((entry) => entry.id)).toEqual([2, 1])
    expect(favorites.entries.value.every((entry) => !Number.isNaN(Date.parse(entry.addedAt)))).toBe(
      true,
    )
  })

  it('removes entries and can clear and restore', () => {
    const favorites = useFavorites()
    favorites.toggle(1)
    favorites.toggle(2)
    favorites.remove(1)
    expect(favorites.entries.value.map((entry) => entry.id)).toEqual([2])

    const snapshot = favorites.clear()
    expect(snapshot).toHaveLength(1)
    expect(favorites.count.value).toBe(0)

    favorites.restore(snapshot)
    expect(favorites.isFavorite(2)).toBe(true)
  })

  it('pins favorites to the front of the ordered list', () => {
    const favorites = useFavorites()
    favorites.toggle(1)
    favorites.toggle(2)
    favorites.toggle(3)
    expect(favorites.orderedEntries.value.map((entry) => entry.id)).toEqual([3, 2, 1])
    expect(favorites.togglePin(1)).toBe(true)
    expect(favorites.isPinned(1)).toBe(true)
    expect(favorites.orderedEntries.value.map((entry) => entry.id)).toEqual([1, 3, 2])
    expect(favorites.togglePin(1)).toBe(false)
    expect(favorites.orderedEntries.value.map((entry) => entry.id)).toEqual([3, 2, 1])
    expect(favorites.togglePin(999)).toBe(false)
  })

  it('drops the pin when a favorite is removed', () => {
    const favorites = useFavorites()
    favorites.toggle(7)
    favorites.togglePin(7)
    expect(favorites.isPinned(7)).toBe(true)
    favorites.remove(7)
    expect(favorites.isPinned(7)).toBe(false)
    expect(favorites.pinnedIds.value.size).toBe(0)
  })

  it('ignores malformed stored data', () => {
    window.localStorage.setItem(FAVORITES_KEY, '{not-json')
    expect(() => useFavorites()).not.toThrow()
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([{ nope: true }, { id: 3 }]))
    const favorites = useFavorites()
    favorites.clear()
    expect(favorites.count.value).toBe(0)
  })

  it('syncs from another tab through the storage event', async () => {
    const favorites = useFavorites()
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([{ id: 42, addedAt: '2026-01-01' }]))
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: FAVORITES_KEY,
        newValue: window.localStorage.getItem(FAVORITES_KEY),
      }),
    )
    await nextTick()
    expect(favorites.isFavorite(42)).toBe(true)
  })
})
