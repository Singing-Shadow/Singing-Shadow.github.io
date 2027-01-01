import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * A small keyboard shortcut registry for the site.
 *
 * Bindings are plain keys (`t`, `[`, `?`), shifted keys (`shift+t`) or two-key
 * sequences (`g h`). Only Ctrl/Cmd+K style commands may use a modifier; every
 * other binding refuses to fire while Ctrl, Cmd or Alt is held so browser
 * shortcuts (Ctrl+T, Cmd+R, Alt+Left, …) are never hijacked.
 *
 * The registry is deliberately conservative:
 * - editable targets (input / textarea / select / contenteditable) are ignored
 *   unless the binding sets `typing`;
 * - open modal overlays (`[role="dialog"][aria-modal="true"]`) are ignored
 *   unless the binding sets `modal`.
 */
export type ShortcutHandler = (event: KeyboardEvent) => void

export interface ShortcutBinding {
  /**
   * Space separated key sequence. Letters are case-insensitive; prefix a key
   * with `shift+` to require Shift (`shift+t`). A bare letter never matches
   * while Shift is held, so `t` and `shift+t` can coexist.
   */
  keys: string
  run: ShortcutHandler
  /** Match Ctrl (Windows/Linux) or Cmd (macOS) + key. Reserved for Ctrl/Cmd+K. */
  command?: boolean
  /** Keep working while an input, textarea, select or contenteditable is focused. */
  typing?: boolean
  /** Keep working while a modal dialog is open. */
  modal?: boolean
  /** Call `preventDefault()` when the binding fires. Defaults to true. */
  preventDefault?: boolean
}

export interface UseShortcutsOptions {
  bindings: ShortcutBinding[]
  /** How long a sequence prefix (e.g. `g`) waits for its second key. Default 1200ms. */
  sequenceTimeout?: number
  /** Overrides platform detection (mainly for tests). */
  isMac?: boolean
  /** Where to listen. Defaults to `document`. */
  target?: Document | Window
  /**
   * Called with the pending prefix when a sequence starts, and with `null` as
   * soon as it completes, is abandoned, times out or is cancelled. App.vue uses
   * this to show / dismiss the lightweight “g … 等待第二个键” hint.
   */
  onPendingChange?: (prefix: string | null) => void
}

export const DEFAULT_SEQUENCE_TIMEOUT = 1200

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph'])
const LETTER = /^[a-z]$/i

/** Mirrors the platform check that App.vue has always used for Ctrl/Cmd+K. */
export function isMacPlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
}

/** True when a keyboard event originates from a field where typing should win. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false
  const element = target as Partial<HTMLElement>
  if (typeof element.tagName !== 'string') return false
  const tag = element.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (element.isContentEditable === true) return true
  if (typeof element.closest === 'function') {
    return Boolean(
      element.closest(
        '[contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]',
      ),
    )
  }
  return false
}

/** True while any accessible modal dialog is mounted (search, help, lightbox, download). */
export function hasOpenModalOverlay(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(
    document.querySelector(
      '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]',
    ),
  )
}

function matchesToken(
  token: string,
  event: KeyboardEvent,
  binding: ShortcutBinding,
  isMac: boolean,
): boolean {
  if (binding.command) {
    const modifier = isMac ? event.metaKey : event.ctrlKey
    if (!modifier || event.altKey || event.shiftKey) return false
  } else if (event.ctrlKey || event.metaKey || event.altKey) {
    return false
  }

  let wanted = token
  let needsShift: boolean | null = null
  if (wanted.startsWith('shift+')) {
    needsShift = true
    wanted = wanted.slice('shift+'.length)
  }
  if (!wanted) return false

  const key = event.key === 'Spacebar' ? ' ' : event.key
  if (LETTER.test(wanted)) {
    // A bare letter means “without Shift”; `shift+x` means “with Shift”.
    if (needsShift === null) {
      if (event.shiftKey) return false
    } else if (!event.shiftKey) {
      return false
    }
    return key.toLowerCase() === wanted.toLowerCase()
  }

  // Symbols and digits are matched by the character they produce, so `?`
  // matches Shift+/ on a US layout, `+` matches Shift+= and `[` matches
  // the unshifted bracket key.
  if (needsShift === true && !event.shiftKey) return false
  return key === wanted
}

export function useShortcuts(options: UseShortcutsOptions) {
  const isMac = options.isMac ?? isMacPlatform()
  const timeout = options.sequenceTimeout ?? DEFAULT_SEQUENCE_TIMEOUT
  const target: Document | Window = options.target ?? document
  const bindings = options.bindings.map((binding) => ({
    binding,
    tokens: binding.keys
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => token.toLowerCase()),
  }))
  const pending = ref<string | null>(null)
  let timer: number | undefined

  function setPending(next: string | null): void {
    const previous = pending.value
    pending.value = next
    if (previous !== next) options.onPendingChange?.(next)
  }

  function clearPending(): void {
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timer = undefined
    }
    setPending(null)
  }

  function startPending(prefix: string): void {
    if (timer !== undefined) window.clearTimeout(timer)
    setPending(prefix)
    timer = window.setTimeout(() => {
      timer = undefined
      setPending(null)
    }, timeout)
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing || event.key === 'Process') return
    if (event.repeat) return
    // Pure modifier keydowns never start, advance or cancel a sequence.
    if (MODIFIER_KEYS.has(event.key)) return

    const editable = isEditableTarget(event.target)
    const modal = hasOpenModalOverlay()
    const eligible = bindings.filter(
      (entry) =>
        (!editable || entry.binding.typing === true) && (!modal || entry.binding.modal === true),
    )

    // 1. Complete a pending sequence (`g` then `h`).
    if (pending.value) {
      const prefix = pending.value
      const completion = eligible.find(
        (entry) =>
          entry.tokens.length === 2 &&
          entry.tokens[0] === prefix &&
          matchesToken(entry.tokens[1] as string, event, entry.binding, isMac),
      )
      clearPending()
      if (completion) {
        if (completion.binding.preventDefault !== false) event.preventDefault()
        completion.binding.run(event)
        return
      }
      // Not a valid continuation: fall through and treat this key as a fresh press.
    }

    // 2. Single-key bindings, including Ctrl/Cmd chords.
    const single = eligible.find(
      (entry) =>
        entry.tokens.length === 1 &&
        matchesToken(entry.tokens[0] as string, event, entry.binding, isMac),
    )
    if (single) {
      if (single.binding.preventDefault !== false) event.preventDefault()
      single.binding.run(event)
      return
    }

    // 3. Start a sequence. Only two-key sequences are supported.
    const start = eligible.find(
      (entry) =>
        entry.tokens.length === 2 &&
        matchesToken(entry.tokens[0] as string, event, entry.binding, isMac),
    )
    if (start) {
      if (start.binding.preventDefault !== false) event.preventDefault()
      startPending(start.tokens[0] as string)
    }
  }

  onMounted(() => target.addEventListener('keydown', onKeydown as EventListener))
  onBeforeUnmount(() => {
    target.removeEventListener('keydown', onKeydown as EventListener)
    clearPending()
  })

  return { pending, cancel: clearPending, isMac }
}
