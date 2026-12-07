import { computed, ref } from 'vue'

export interface FavoriteEntry {
  id: number
  addedAt: string
}

export const FAVORITES_KEY = 'pising:favorites:v1'

function readEntries(): FavoriteEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (entry): entry is FavoriteEntry =>
          typeof entry === 'object' &&
          entry !== null &&
          typeof (entry as FavoriteEntry).id === 'number' &&
          typeof (entry as FavoriteEntry).addedAt === 'string',
      )
      .slice(0, 500)
  } catch {
    return []
  }
}

const entries = ref<FavoriteEntry[]>(readEntries())

function persist(): void {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(entries.value))
  } catch {
    // Ignore quota / private-mode failures; in-memory state still works.
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== FAVORITES_KEY) return
    entries.value = readEntries()
  })
}

const idSet = computed(() => new Set(entries.value.map((entry) => entry.id)))

export function useFavorites() {
  const count = computed(() => entries.value.length)

  function isFavorite(id: number): boolean {
    return idSet.value.has(id)
  }

  function toggle(id: number): boolean {
    const index = entries.value.findIndex((entry) => entry.id === id)
    if (index >= 0) {
      entries.value = entries.value.filter((entry) => entry.id !== id)
      persist()
      return false
    }
    entries.value = [{ id, addedAt: new Date().toISOString() }, ...entries.value]
    persist()
    return true
  }

  function remove(id: number): void {
    if (!isFavorite(id)) return
    entries.value = entries.value.filter((entry) => entry.id !== id)
    persist()
  }

  function clear(): FavoriteEntry[] {
    const snapshot = [...entries.value]
    entries.value = []
    persist()
    return snapshot
  }

  function restore(snapshot: FavoriteEntry[]): void {
    entries.value = [...snapshot]
    persist()
  }

  return {
    entries,
    ids: idSet,
    count,
    isFavorite,
    toggle,
    remove,
    clear,
    restore,
  }
}

export function resetFavoritesForTests(): void {
  entries.value = []
  try {
    window.localStorage.removeItem(FAVORITES_KEY)
  } catch {
    // no-op
  }
}
