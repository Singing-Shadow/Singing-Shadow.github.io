import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref, type Ref } from 'vue'

import {
  DEFAULT_SEQUENCE_TIMEOUT,
  hasOpenModalOverlay,
  isEditableTarget,
  isMacPlatform,
  useShortcuts,
  type ShortcutBinding,
  type UseShortcutsOptions,
} from '@/composables/useShortcuts'

type HarnessOptions = Partial<Omit<UseShortcutsOptions, 'bindings' | 'onPendingChange'>>

function mountShortcuts(
  bindings: ShortcutBinding[],
  options: HarnessOptions = {},
  onPendingChange: (prefix: string | null) => void = vi.fn(),
) {
  const state: { pending: Ref<string | null> } = { pending: ref(null) }
  const Harness = defineComponent({
    setup() {
      const shortcuts = useShortcuts({ bindings, onPendingChange, ...options })
      state.pending = shortcuts.pending
      return () => h('div', { class: 'harness' })
    },
  })
  const wrapper = mount(Harness, { attachTo: document.body })
  return { wrapper, pending: state.pending, onPendingChange }
}

function press(
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document,
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

function addDialog(): HTMLElement {
  const dialog = document.createElement('div')
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')
  document.body.appendChild(dialog)
  return dialog
}

function addEditable(tag: 'input' | 'textarea' | 'select' | 'contenteditable'): HTMLElement {
  if (tag === 'contenteditable') {
    const div = document.createElement('div')
    div.setAttribute('contenteditable', 'true')
    div.tabIndex = 0
    document.body.appendChild(div)
    return div
  }
  const element = document.createElement(tag)
  document.body.appendChild(element)
  return element
}

describe('useShortcuts', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('runs single-key bindings and prevents the browser default', () => {
    const onTheme = vi.fn()
    const onBracket = vi.fn()
    mountShortcuts([
      { keys: 't', run: onTheme },
      { keys: '[', run: onBracket },
    ])

    const event = press('t')
    expect(onTheme).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)

    press('[')
    expect(onBracket).toHaveBeenCalledTimes(1)
  })

  it('keeps `t` and `Shift+T` as separate bindings', () => {
    const onNext = vi.fn()
    const onPrevious = vi.fn()
    mountShortcuts([
      { keys: 't', run: onNext },
      { keys: 'shift+t', run: onPrevious },
    ])

    press('t')
    press('T', { shiftKey: true })
    press('T', { shiftKey: true })
    expect(onNext).toHaveBeenCalledTimes(1)
    expect(onPrevious).toHaveBeenCalledTimes(2)
  })

  it('never hijacks browser modifier combinations or auto-repeat', () => {
    const onTheme = vi.fn()
    mountShortcuts([{ keys: 't', run: onTheme }])

    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { repeat: true }]) {
      const event = press('t', init)
      expect(event.defaultPrevented).toBe(false)
    }
    press('t', { isComposing: true })
    press('T', { shiftKey: true })
    expect(onTheme).not.toHaveBeenCalled()
  })

  it('ignores editable targets unless a binding opts in', () => {
    const onTheme = vi.fn()
    const onSearch = vi.fn()
    const onTyping = vi.fn()
    mountShortcuts([
      { keys: 't', run: onTheme },
      { keys: 'k', command: true, typing: true, modal: true, run: onSearch },
      { keys: 'x', typing: true, run: onTyping },
    ])

    for (const tag of ['input', 'textarea', 'select', 'contenteditable'] as const) {
      const element = addEditable(tag)
      const themeEvent = press('t', {}, element)
      expect(themeEvent.defaultPrevented).toBe(false)
      press('x', {}, element)
      press('k', { ctrlKey: true }, element)
    }

    expect(onTheme).not.toHaveBeenCalled()
    expect(onTyping).toHaveBeenCalledTimes(4)
    expect(onSearch).toHaveBeenCalledTimes(4)
  })

  it('suppresses bindings while an accessible modal is open, except opt-ins', () => {
    const onTheme = vi.fn()
    const onHelp = vi.fn()
    const onSearch = vi.fn()
    mountShortcuts([
      { keys: 't', run: onTheme },
      { keys: '?', modal: true, run: onHelp },
      { keys: 'k', command: true, typing: true, modal: true, run: onSearch },
    ])

    const dialog = addDialog()
    expect(hasOpenModalOverlay()).toBe(true)

    const blocked = press('t')
    expect(blocked.defaultPrevented).toBe(false)
    press('?', { shiftKey: true })
    press('k', { ctrlKey: true })
    expect(onTheme).not.toHaveBeenCalled()
    expect(onHelp).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledTimes(1)

    dialog.remove()
    expect(hasOpenModalOverlay()).toBe(false)
    press('t')
    expect(onTheme).toHaveBeenCalledTimes(1)
  })

  it('uses Cmd on macOS and Ctrl elsewhere for command bindings', () => {
    const onSearch = vi.fn()
    const { wrapper } = mountShortcuts([{ keys: 'k', command: true, run: onSearch }], {
      isMac: true,
    })

    const wrong = press('k', { ctrlKey: true })
    expect(wrong.defaultPrevented).toBe(false)
    const right = press('k', { metaKey: true })
    expect(right.defaultPrevented).toBe(true)
    expect(onSearch).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    const onSearchPc = vi.fn()
    mountShortcuts([{ keys: 'k', command: true, run: onSearchPc }], { isMac: false })
    press('k', { metaKey: true })
    press('k', { ctrlKey: true, shiftKey: true })
    expect(onSearchPc).not.toHaveBeenCalled()
    press('k', { ctrlKey: true })
    expect(onSearchPc).toHaveBeenCalledTimes(1)
  })

  it('runs `g` sequences and reports the pending prefix', () => {
    const onHome = vi.fn()
    const onGallery = vi.fn()
    const onTheme = vi.fn()
    const { pending, onPendingChange } = mountShortcuts([
      { keys: 'g h', run: onHome },
      { keys: 'g g', run: onGallery },
      { keys: 't', run: onTheme },
    ])

    const g = press('g')
    expect(g.defaultPrevented).toBe(true)
    expect(pending.value).toBe('g')
    expect(onPendingChange).toHaveBeenLastCalledWith('g')

    const h = press('h')
    expect(onHome).toHaveBeenCalledTimes(1)
    expect(h.defaultPrevented).toBe(true)
    expect(pending.value).toBeNull()
    expect(onPendingChange).toHaveBeenLastCalledWith(null)

    press('g')
    press('g')
    expect(onGallery).toHaveBeenCalledTimes(1)
    expect(onHome).toHaveBeenCalledTimes(1)

    // A second key that is not part of the sequence abandons it…
    press('g')
    press('x')
    expect(pending.value).toBeNull()
    press('h')
    expect(onHome).toHaveBeenCalledTimes(1)

    // …while a valid single-key binding still fires and clears the prefix.
    press('g')
    press('t')
    expect(onTheme).toHaveBeenCalledTimes(1)
    expect(pending.value).toBeNull()
  })

  it('does not start a sequence from inside an input', () => {
    const onHome = vi.fn()
    const { pending, onPendingChange } = mountShortcuts([{ keys: 'g h', run: onHome }])
    const input = addEditable('input')

    press('g', {}, input)
    expect(pending.value).toBeNull()
    expect(onPendingChange).not.toHaveBeenCalled()
    press('h')
    expect(onHome).not.toHaveBeenCalled()
  })

  it('resets a pending sequence after the timeout', () => {
    vi.useFakeTimers()
    const onHome = vi.fn()
    const { pending, onPendingChange } = mountShortcuts([{ keys: 'g h', run: onHome }])

    press('g')
    expect(pending.value).toBe('g')
    vi.advanceTimersByTime(DEFAULT_SEQUENCE_TIMEOUT - 1)
    expect(pending.value).toBe('g')
    vi.advanceTimersByTime(1)
    expect(pending.value).toBeNull()
    expect(onPendingChange).toHaveBeenLastCalledWith(null)

    press('h')
    expect(onHome).not.toHaveBeenCalled()
  })

  it('abandons a pending sequence when an overlay opens', () => {
    const onHome = vi.fn()
    const { pending, onPendingChange } = mountShortcuts([{ keys: 'g h', run: onHome }])

    press('g')
    addDialog()
    press('h')
    expect(pending.value).toBeNull()
    expect(onPendingChange).toHaveBeenLastCalledWith(null)
    expect(onHome).not.toHaveBeenCalled()
  })

  it('cleans up its listener and pending timer on unmount', () => {
    const onTheme = vi.fn()
    const onHome = vi.fn()
    const { wrapper, onPendingChange } = mountShortcuts([
      { keys: 't', run: onTheme },
      { keys: 'g h', run: onHome },
    ])

    press('g')
    wrapper.unmount()
    expect(onPendingChange).toHaveBeenLastCalledWith(null)
    press('h')
    press('t')
    expect(onHome).not.toHaveBeenCalled()
    expect(onTheme).not.toHaveBeenCalled()
  })

  it('detects editable targets and the macOS platform', () => {
    const input = addEditable('input')
    const contenteditable = addEditable('contenteditable')
    expect(isEditableTarget(input)).toBe(true)
    expect(isEditableTarget(contenteditable)).toBe(true)
    expect(isEditableTarget(document.body)).toBe(false)
    expect(isEditableTarget(null)).toBe(false)

    const platform = vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue('MacIntel')
    expect(isMacPlatform()).toBe(true)
    platform.mockReturnValue('Win32')
    expect(isMacPlatform()).toBe(false)
    platform.mockRestore()
  })
})
