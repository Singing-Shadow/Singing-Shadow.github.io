import { computed, ref, watch } from 'vue'

export type ThemeName =
  'sakura' | 'light' | 'ocean' | 'matcha' | 'lavender' | 'sunset' | 'paper' | 'dark'
export type ThemePreference = ThemeName | 'system'
export type EffectiveTheme = ThemeName

export interface ThemeMeta {
  label: string
  description: string
  /** Browser chrome / mobile status bar color. */
  color: string
  /** Swatch used in the theme menu. */
  swatch: [string, string, string]
  dark: boolean
}

export const THEME_KEY = 'pising:theme'
export const DEFAULT_THEME: ThemePreference = 'sakura'

export const THEME_META: Record<ThemeName, ThemeMeta> = {
  sakura: {
    label: '樱花粉',
    description: '暖纸、樱粉与一点金 · 默认',
    color: '#fff8f5',
    swatch: ['#fff8f5', '#c13b5c', '#33222a'],
    dark: false,
  },
  light: {
    label: '晴空',
    description: '干净的白底与 Pixiv 蓝',
    color: '#fafbfc',
    swatch: ['#fafbfc', '#0096fa', '#1a1e26'],
    dark: false,
  },
  ocean: {
    label: '海盐',
    description: '海盐白与清透青蓝',
    color: '#f3fbfb',
    swatch: ['#f3fbfb', '#0f7b8a', '#17323a'],
    dark: false,
  },
  matcha: {
    label: '抹茶',
    description: '米白、春绿与一点桃色',
    color: '#f8fbf5',
    swatch: ['#f8fbf5', '#4d7a46', '#243226'],
    dark: false,
  },
  lavender: {
    label: '暮紫',
    description: '暮色紫与玫瑰灰',
    color: '#f9f7fc',
    swatch: ['#f9f7fc', '#6a55b0', '#2f2744'],
    dark: false,
  },
  sunset: {
    label: '落日',
    description: '落日橘与暖棕纸感',
    color: '#fff9f3',
    swatch: ['#fff9f3', '#c25a2e', '#3a2a23'],
    dark: false,
  },
  paper: {
    label: '墨纸',
    description: '旧纸、墨色与赭石',
    color: '#f7f4ed',
    swatch: ['#f7f4ed', '#7a5a2e', '#24211b'],
    dark: false,
  },
  dark: {
    label: '深夜',
    description: '深夜墨蓝与冷光',
    color: '#0d1017',
    swatch: ['#0d1017', '#6fb8ff', '#edf1f7'],
    dark: true,
  },
}

export const THEME_ORDER: ThemePreference[] = [
  'sakura',
  'light',
  'ocean',
  'matcha',
  'lavender',
  'sunset',
  'paper',
  'dark',
  'system',
]

const VALID: ThemePreference[] = THEME_ORDER

export const THEME_LABELS: Record<ThemePreference, string> = {
  ...Object.fromEntries(Object.entries(THEME_META).map(([key, meta]) => [key, meta.label])),
  system: '跟随系统',
} as Record<ThemePreference, string>

export const THEME_DESCRIPTIONS: Record<ThemePreference, string> = {
  ...Object.fromEntries(Object.entries(THEME_META).map(([key, meta]) => [key, meta.description])),
  system: '随系统深浅色自动切换',
} as Record<ThemePreference, string>

function readPreference(): ThemePreference {
  if (typeof window === 'undefined') return DEFAULT_THEME
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    return VALID.includes(saved as ThemePreference) ? (saved as ThemePreference) : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

const preference = ref<ThemePreference>(readPreference())
const systemDark = ref(
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false,
)

export const effectiveTheme = computed<EffectiveTheme>(() =>
  preference.value === 'system' ? (systemDark.value ? 'dark' : 'light') : preference.value,
)

function applyTheme(theme: EffectiveTheme): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = THEME_META[theme].dark ? 'dark' : 'light'
  const meta = document.getElementById('theme-color-meta')
  if (meta) meta.setAttribute('content', THEME_META[theme].color)
}

let initialized = false

function initialize(): void {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  if (window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = (event: MediaQueryListEvent) => {
      systemDark.value = event.matches
    }
    if (media.addEventListener) media.addEventListener('change', update)
    else media.addListener(update)
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_KEY) return
    const next = event.newValue as ThemePreference | null
    preference.value = next && VALID.includes(next) ? next : DEFAULT_THEME
  })
}

initialize()
watch(effectiveTheme, applyTheme, { immediate: true })

export function setTheme(next: ThemePreference): void {
  preference.value = next
  try {
    window.localStorage.setItem(THEME_KEY, next)
  } catch {
    // Storage can be unavailable in private modes; the current session still works.
  }
}

export function cycleTheme(): ThemePreference {
  const index = THEME_ORDER.indexOf(preference.value)
  const next = THEME_ORDER[(index + 1) % THEME_ORDER.length] as ThemePreference
  setTheme(next)
  return next
}

export function useTheme() {
  return {
    preference,
    effective: effectiveTheme,
    setTheme,
    cycleTheme,
  }
}

export function resetThemeForTests(): void {
  preference.value = 'sakura'
  systemDark.value = false
  initialized = false
  applyTheme('sakura')
}
