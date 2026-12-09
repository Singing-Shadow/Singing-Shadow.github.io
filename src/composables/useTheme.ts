import { computed, ref, watch } from 'vue'

export type ThemePreference = 'light' | 'dark' | 'sakura' | 'system'
export type EffectiveTheme = 'light' | 'dark' | 'sakura'

export const THEME_KEY = 'pising:theme'
const VALID: ThemePreference[] = ['light', 'dark', 'sakura', 'system']

const THEME_COLORS: Record<EffectiveTheme, string> = {
  light: '#fafbfc',
  dark: '#0f1217',
  sakura: '#fff7f9',
}

function readPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system'
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    return VALID.includes(saved as ThemePreference) ? (saved as ThemePreference) : 'system'
  } catch {
    return 'system'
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
  document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light'
  const meta = document.getElementById('theme-color-meta')
  if (meta) meta.setAttribute('content', THEME_COLORS[theme])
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
    preference.value = next && VALID.includes(next) ? next : 'system'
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
  let next: ThemePreference
  if (preference.value === 'system') {
    next = effectiveTheme.value === 'dark' ? 'light' : 'sakura'
  } else if (preference.value === 'light') {
    next = 'sakura'
  } else if (preference.value === 'sakura') {
    next = 'dark'
  } else {
    next = 'system'
  }
  setTheme(next)
  return next
}

export const THEME_LABELS: Record<ThemePreference, string> = {
  light: '浅色',
  dark: '深色',
  sakura: '樱花粉',
  system: '跟随系统',
}

export const THEME_DESCRIPTIONS: Record<ThemePreference, string> = {
  light: '干净的白底与 Pixiv 蓝',
  dark: '低光环境下的深色界面',
  sakura: '旧站的樱花粉与暖纸色',
  system: '随系统深浅色自动切换',
}

export const THEME_ORDER: ThemePreference[] = ['light', 'sakura', 'dark', 'system']

export function useTheme() {
  return {
    preference,
    effective: effectiveTheme,
    setTheme,
    cycleTheme,
  }
}

export function resetThemeForTests(): void {
  preference.value = 'system'
  systemDark.value = false
  initialized = false
  applyTheme('light')
}
