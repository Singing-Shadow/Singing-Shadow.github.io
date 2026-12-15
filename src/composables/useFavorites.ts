import { computed, ref } from 'vue'

export interface FavoriteEntry {
  id: number
  addedAt: string
  pinned?: boolean
  pinnedAt?: string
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
      .map((entry) => ({
        ...entry,
        pinned: entry.pinned === true,
        pinnedAt: typeof entry.pinnedAt === 'string' ? entry.pinnedAt : undefined,
      }))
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
const pinnedSet = computed(
  () => new Set(entries.value.filter((entry) => entry.pinned).map((entry) => entry.id)),
)

export function useFavorites() {
  const count = computed(() => entries.value.length)

  function isFavorite(id: number): boolean {
    return idSet.value.has(id)
  }

  function isPinned(id: number): boolean {
    return pinnedSet.value.has(id)
  }

  function toggle(id: number): boolean {
    const index = entries.value.findIndex((entry) => entry.id === id)
    if (index >= 0) {
      entries.value = entries.value.filter((entry) => entry.id !== id)
      persist()
      return false
    }
    entries.value = [{ id, addedAt: new Date().toISOString(), pinned: false }, ...entries.value]
    persist()
    return true
  }

  function togglePin(id: number): boolean {
    const index = entries.value.findIndex((entry) => entry.id === id)
    if (index < 0) return false
    const nextPinned = !entries.value[index]?.pinned
    entries.value = entries.value.map((entry, entryIndex) =>
      entryIndex === index
        ? {
            ...entry,
            pinned: nextPinned,
            pinnedAt: nextPinned ? new Date().toISOString() : undefined,
          }
        : entry,
    )
    persist()
    return nextPinned
  }

  /** Pinned works first (newest pin first), then the rest in added order. */
  const orderedEntries = computed<FavoriteEntry[]>(() => {
    const pinned = entries.value
      .filter((entry) => entry.pinned)
      .sort((a, b) => (b.pinnedAt ?? '').localeCompare(a.pinnedAt ?? ''))
    const rest = entries.value.filter((entry) => !entry.pinned)
    return [...pinned, ...rest]
  })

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
    orderedEntries,
    ids: idSet,
    pinnedIds: pinnedSet,
    count,
    isFavorite,
    isPinned,
    toggle,
    togglePin,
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
