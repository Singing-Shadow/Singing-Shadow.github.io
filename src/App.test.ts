import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from '@/App.vue'
import { resetSearchPaletteForTests, useSearchPalette } from '@/composables/useSearchPalette'
import { resetShortcutHelpForTests, useShortcutHelp } from '@/composables/useShortcutHelp'
import { useTheme } from '@/composables/useTheme'
import { useToast } from '@/composables/useToast'
import { mountWithRouter } from '@/test/router'

function press(
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document,
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

function addInput(): HTMLInputElement {
  const input = document.createElement('input')
  input.type = 'text'
  document.body.appendChild(input)
  return input
}

async function settle(): Promise<void> {
  await flushPromises()
}

describe('App', () => {
  beforeEach(() => {
    resetShortcutHelpForTests()
    resetSearchPaletteForTests()
  })

  afterEach(() => {
    resetShortcutHelpForTests()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('renders the shell and opens the search palette with Ctrl/Cmd+K', async () => {
    const { wrapper } = await mountWithRouter(App)
    expect(wrapper.find('.site-header').exists()).toBe(true)
    expect(wrapper.find('.site-footer').exists()).toBe(true)
    expect(wrapper.find('.skip-link').exists()).toBe(true)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    await flushPromises()
    expect(useSearchPalette().isOpen.value).toBe(true)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    await flushPromises()
    expect(useSearchPalette().isOpen.value).toBe(false)
  })

  it('opens and closes the shortcut help with ? and Escape, suppressing other shortcuts', async () => {
    const { wrapper } = await mountWithRouter(App)
    const help = useShortcutHelp()
    const theme = useTheme()

    press('?', { shiftKey: true })
    await settle()

    expect(help.isOpen.value).toBe(true)
    const panel = wrapper.get('.shortcut-help__panel')
    expect(panel.attributes('role')).toBe('dialog')
    expect(panel.attributes('aria-modal')).toBe('true')
    expect(document.activeElement).toBe(wrapper.get('button[aria-label="关闭快捷键帮助"]').element)

    // While help is open, global bindings stay quiet…
    press('t')
    press('g')
    press('r')
    await settle()
    expect(theme.preference.value).toBe('sakura')
    expect(wrapper.find('.site-footer').exists()).toBe(true)

    // …but ? toggles the overlay closed again.
    press('?', { shiftKey: true })
    await settle()
    expect(help.isOpen.value).toBe(false)
    expect(wrapper.find('.shortcut-help__panel').exists()).toBe(false)

    // Escape closes as well (via the focus trap).
    press('?', { shiftKey: true })
    await settle()
    expect(help.isOpen.value).toBe(true)
    press('Escape')
    await settle()
    expect(help.isOpen.value).toBe(false)
    expect(wrapper.find('.shortcut-help__panel').exists()).toBe(false)
  })

  it('opens the help from the footer button and returns focus to it', async () => {
    const { wrapper } = await mountWithRouter(App)
    const trigger = wrapper.get('.site-footer__shortcut')

    await trigger.trigger('click')
    await settle()
    expect(useShortcutHelp().isOpen.value).toBe(true)
    expect(wrapper.find('.shortcut-help__panel').exists()).toBe(true)

    await wrapper.get('button[aria-label="关闭快捷键帮助"]').trigger('click')
    await settle()
    expect(useShortcutHelp().isOpen.value).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('navigates with every g sequence and resets a stale prefix', async () => {
    const { router } = await mountWithRouter(App, { route: '/gallery' })
    const { toasts } = useToast()

    press('g')
    expect(toasts.value.at(-1)?.message).toBe('g … 等待第二个键')
    press('r')
    await settle()
    expect(router.currentRoute.value.name).toBe('ranking')
    expect(toasts.value).toHaveLength(0)

    press('g')
    press('g')
    await settle()
    expect(router.currentRoute.value.name).toBe('gallery')

    press('g')
    press('c')
    await settle()
    expect(router.currentRoute.value.name).toBe('catalog')

    press('g')
    press('f')
    await settle()
    expect(router.currentRoute.value.name).toBe('favorites')

    press('g')
    press('a')
    await settle()
    expect(router.currentRoute.value.name).toBe('about')

    press('g')
    press('h')
    await settle()
    expect(router.currentRoute.value.name).toBe('home')

    // An unrelated key cancels the pending prefix.
    press('g')
    press('x')
    press('r')
    await settle()
    expect(router.currentRoute.value.name).toBe('home')
    expect(toasts.value).toHaveLength(0)
  })

  it('ignores shortcuts while typing, but keeps Ctrl/Cmd+K available', async () => {
    const { router } = await mountWithRouter(App, { route: '/gallery' })
    const input = addInput()
    const theme = useTheme()
    const search = useSearchPalette()
    const help = useShortcutHelp()

    const typedT = press('t', {}, input)
    expect(typedT.defaultPrevented).toBe(false)
    press('T', { shiftKey: true }, input)
    press('g', {}, input)
    press('h', {}, input)
    press('d', {}, input)
    await settle()
    expect(theme.preference.value).toBe('sakura')
    expect(router.currentRoute.value.name).toBe('gallery')
    expect(help.isOpen.value).toBe(false)

    press('k', { ctrlKey: true }, input)
    await settle()
    expect(search.isOpen.value).toBe(true)

    // Ctrl/Cmd+K toggles the palette closed again from the same input.
    press('k', { ctrlKey: true }, input)
    await settle()
    expect(search.isOpen.value).toBe(false)
  })

  it('cycles themes with t and Shift+T', async () => {
    await mountWithRouter(App)
    const theme = useTheme()

    press('t')
    expect(theme.preference.value).toBe('light')
    press('t')
    expect(theme.preference.value).toBe('ocean')
    press('T', { shiftKey: true })
    expect(theme.preference.value).toBe('light')
    press('T', { shiftKey: true })
    expect(theme.preference.value).toBe('sakura')
    // Wraps around to the last preference as well.
    press('T', { shiftKey: true })
    expect(theme.preference.value).toBe('system')
    // And `t` wraps forward from the last preference to the first.
    press('t')
    expect(theme.preference.value).toBe('sakura')
    expect(useToast().toasts.value.at(-1)?.message).toBe('主题：樱花粉')
  })

  it('never hijacks browser modifier combinations', async () => {
    const { router } = await mountWithRouter(App, { route: '/gallery' })
    const theme = useTheme()

    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      const event = press('t', init)
      expect(event.defaultPrevented).toBe(false)
      expect(theme.preference.value).toBe('sakura')
    }

    press('g', { ctrlKey: true })
    press('h')
    await settle()
    expect(router.currentRoute.value.name).toBe('gallery')
  })

  it('lets Ctrl/Cmd+K hand over from help to search, but never stacks modals', async () => {
    const { wrapper } = await mountWithRouter(App)
    const help = useShortcutHelp()
    const search = useSearchPalette()

    press('?', { shiftKey: true })
    await settle()
    expect(help.isOpen.value).toBe(true)

    press('k', { ctrlKey: true })
    await settle()
    expect(help.isOpen.value).toBe(false)
    expect(search.isOpen.value).toBe(true)
    expect(wrapper.find('.shortcut-help__panel').exists()).toBe(false)

    // `?` cannot open help on top of the search palette.
    press('?', { shiftKey: true })
    await settle()
    expect(help.isOpen.value).toBe(false)

    // Ctrl/Cmd+K still toggles search from inside a modal.
    press('k', { ctrlKey: true })
    await settle()
    expect(search.isOpen.value).toBe(false)

    // A download dialog owns Escape and sits above the palette, so search is
    // never opened underneath one. Ctrl/Cmd+K hands over by dismissing it first.
    const orphanDownload = document.createElement('div')
    orphanDownload.className = 'download-dialog'
    document.body.appendChild(orphanDownload)
    press('k', { ctrlKey: true })
    await settle()
    expect(search.isOpen.value).toBe(false)
    orphanDownload.remove()

    const download = document.createElement('div')
    download.className = 'download-dialog'
    const closeButton = document.createElement('button')
    closeButton.type = 'button'
    closeButton.className = 'download-dialog__close'
    closeButton.addEventListener('click', () => download.remove())
    download.appendChild(closeButton)
    document.body.appendChild(download)

    press('k', { ctrlKey: true })
    await settle()
    expect(closeButton.isConnected).toBe(false)
    expect(search.isOpen.value).toBe(true)
    expect(help.isOpen.value).toBe(false)

    press('k', { ctrlKey: true })
    await settle()
    expect(search.isOpen.value).toBe(false)
  })
})
