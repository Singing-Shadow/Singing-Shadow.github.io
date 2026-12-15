import { computed, ref, watch } from 'vue'

export type FontChoice = 'sans' | 'serif' | 'kai' | 'round' | 'mono' | 'latin'

export interface FontOption {
  value: FontChoice
  label: string
  hint: string
  sample: string
  /** The CSS custom property that previews this family directly. */
  cssVar: string
}

export interface FontPreset {
  id: string
  label: string
  ui: FontChoice
  display: FontChoice
}

export const UI_FONT_KEY = 'pising:font-ui'
export const DISPLAY_FONT_KEY = 'pising:font-display'
export const DEFAULT_UI_FONT: FontChoice = 'sans'
export const DEFAULT_DISPLAY_FONT: FontChoice = 'sans'

export const FONT_OPTIONS: FontOption[] = [
  {
    value: 'sans',
    label: '现代黑体',
    hint: '清晰、中性，适合大多数屏幕',
    sample: '把喜欢的画，收进一座小小的美术馆。',
    cssVar: 'var(--font-sans)',
  },
  {
    value: 'serif',
    label: '书卷宋体',
    hint: '宋体的横细竖粗，像旧画册的扉页',
    sample: '把喜欢的画，收进一座小小的美术馆。',
    cssVar: 'var(--font-serif)',
  },
  {
    value: 'kai',
    label: '温润楷体',
    hint: '手写的温度，适合慢慢读的说明',
    sample: '把喜欢的画，收进一座小小的美术馆。',
    cssVar: 'var(--font-kai)',
  },
  {
    value: 'round',
    label: '柔和圆体',
    hint: '圆润的笔画，更轻快、更亲近',
    sample: '把喜欢的画，收进一座小小的美术馆。',
    cssVar: 'var(--font-round)',
  },
  {
    value: 'mono',
    label: '极客等宽',
    hint: '等宽字母与编号，带一点终端感',
    sample: 'Pising 2024 / 2026 · 76 works',
    cssVar: 'var(--font-mono)',
  },
  {
    value: 'latin',
    label: '西文衬线',
    hint: 'Georgia 与宋体搭配，杂志式标题',
    sample: 'Pising — A private illustration archive.',
    cssVar: 'var(--font-latin)',
  },
]

export const FONT_PRESETS: FontPreset[] = [
  { id: 'default', label: '原味', ui: 'sans', display: 'sans' },
  { id: 'magazine', label: '画册', ui: 'sans', display: 'latin' },
  { id: 'literary', label: '书卷', ui: 'serif', display: 'serif' },
  { id: 'handbook', label: '手账', ui: 'kai', display: 'kai' },
  { id: 'soft', label: '柔和', ui: 'round', display: 'round' },
  { id: 'terminal', label: '极客', ui: 'mono', display: 'mono' },
]

const VALID: FontChoice[] = FONT_OPTIONS.map((option) => option.value)

function readChoice(key: string, fallback: FontChoice): FontChoice {
  if (typeof window === 'undefined') return fallback
  try {
    const saved = window.localStorage.getItem(key)
    return VALID.includes(saved as FontChoice) ? (saved as FontChoice) : fallback
  } catch {
    return fallback
  }
}

const uiFont = ref<FontChoice>(readChoice(UI_FONT_KEY, DEFAULT_UI_FONT))
const displayFont = ref<FontChoice>(readChoice(DISPLAY_FONT_KEY, DEFAULT_DISPLAY_FONT))

function applyFonts(): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.fontUi = uiFont.value
  root.dataset.fontDisplay = displayFont.value
}

let initialized = false

function initialize(): void {
  if (initialized || typeof window === 'undefined') return
  initialized = true
  window.addEventListener('storage', (event) => {
    if (event.key === UI_FONT_KEY) {
      const next = event.newValue as FontChoice | null
      uiFont.value = next && VALID.includes(next) ? next : DEFAULT_UI_FONT
    }
    if (event.key === DISPLAY_FONT_KEY) {
      const next = event.newValue as FontChoice | null
      displayFont.value = next && VALID.includes(next) ? next : DEFAULT_DISPLAY_FONT
    }
  })
}

initialize()
watch([uiFont, displayFont], applyFonts, { immediate: true })

function persist(key: string, value: FontChoice): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // The session still works when storage is unavailable.
  }
}

export function setUiFont(next: FontChoice): void {
  uiFont.value = next
  persist(UI_FONT_KEY, next)
}

export function setDisplayFont(next: FontChoice): void {
  displayFont.value = next
  persist(DISPLAY_FONT_KEY, next)
}

export function applyFontPreset(preset: FontPreset): void {
  setUiFont(preset.ui)
  setDisplayFont(preset.display)
}

export const activeFontPreset = computed(
  () =>
    FONT_PRESETS.find((item) => item.ui === uiFont.value && item.display === displayFont.value)?.id,
)

export function useFont() {
  return {
    uiFont,
    displayFont,
    activePreset: activeFontPreset,
    setUiFont,
    setDisplayFont,
    applyPreset: applyFontPreset,
  }
}

export function resetFontsForTests(): void {
  uiFont.value = DEFAULT_UI_FONT
  displayFont.value = DEFAULT_DISPLAY_FONT
  initialized = false
  applyFonts()
}
