import { computed, ref } from 'vue'

export const RECENT_SEARCH_KEY = 'pising:recent-searches:v1'
const MAX_RECENT = 5

function readRecent(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(RECENT_SEARCH_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENT)
  } catch {
    return []
  }
}

const isOpen = ref(false)
const query = ref('')
const recent = ref<string[]>(readRecent())

function persistRecent(): void {
  try {
    window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(recent.value))
  } catch {
    // no-op
  }
}

export function useSearchPalette() {
  const recentSearches = computed(() => recent.value.slice(0, MAX_RECENT))

  function open(initialQuery = ''): void {
    query.value = initialQuery
    isOpen.value = true
  }

  function close(): void {
    isOpen.value = false
    query.value = ''
  }

  function toggle(): void {
    if (isOpen.value) close()
    else open()
  }

  function remember(value: string): void {
    const term = value.trim()
    if (!term) return
    recent.value = [term, ...recent.value.filter((item) => item !== term)].slice(0, MAX_RECENT)
    persistRecent()
  }

  function removeRecent(value: string): void {
    recent.value = recent.value.filter((item) => item !== value)
    persistRecent()
  }

  function clearRecent(): void {
    recent.value = []
    persistRecent()
  }

  return {
    isOpen,
    query,
    recentSearches,
    open,
    close,
    toggle,
    remember,
    removeRecent,
    clearRecent,
  }
}

export function resetSearchPaletteForTests(): void {
  isOpen.value = false
  query.value = ''
  recent.value = []
  try {
    window.localStorage.removeItem(RECENT_SEARCH_KEY)
  } catch {
    // no-op
  }
}
