import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import ShortcutHelp from '@/components/ShortcutHelp.vue'
import { resetShortcutHelpForTests, useShortcutHelp } from '@/composables/useShortcutHelp'
import { hasOpenModalOverlay } from '@/composables/useShortcuts'

function mountHelp(open = true, trigger?: HTMLElement) {
  const help = useShortcutHelp()
  if (open) help.open(trigger)
  const wrapper = mount(ShortcutHelp, {
    attachTo: document.body,
    global: { stubs: { Teleport: true } },
  })
  return { wrapper, help }
}

function pressEscape(): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  })
  document.dispatchEvent(event)
  return event
}

describe('ShortcutHelp', () => {
  afterEach(() => {
    resetShortcutHelpForTests()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('stays closed until opened, then renders an accessible, grouped cheat sheet', async () => {
    const { wrapper, help } = mountHelp(false)
    expect(wrapper.find('.shortcut-help').exists()).toBe(false)

    help.open()
    await flushPromises()

    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.attributes('aria-modal')).toBe('true')
    expect(dialog.attributes('aria-labelledby')).toBe('shortcut-help-title')
    expect(wrapper.get('#shortcut-help-title').text()).toBe('快捷键与手势')
    expect(hasOpenModalOverlay()).toBe(true)

    const titles = wrapper.findAll('.shortcut-help__group-title').map((item) => item.text())
    expect(titles).toEqual(['全局', '作品页', '灯箱', '移动手势'])

    const text = wrapper.text()
    for (const label of [
      '打开 / 关闭搜索',
      '回到首页',
      '下一个主题',
      '上一幅作品',
      '下一幅作品',
      '收藏 / 取消收藏',
      '打开大图',
      '下载原图',
      '重置缩放',
      '滚轮缩放',
      '双指捏合',
      '左右滑动',
      '下滑',
    ]) {
      expect(text).toContain(label)
    }

    // Every shortcut / gesture is rendered with a <kbd> chip, including the
    // platform-specific modifier, the G sequence and gesture pills.
    const kbds = wrapper.findAll('kbd.shortcut-help__kbd').map((item) => item.text())
    expect(kbds).toContain('Ctrl')
    // Six `G …` sequences; the gallery one is `G` then `G`.
    expect(kbds.filter((cap) => cap === 'G')).toHaveLength(7)
    expect(kbds.filter((cap) => cap === 'H')).toHaveLength(1)
    expect(kbds).toContain('?')
    expect(kbds).toContain('Shift')
    expect(kbds).toContain('Esc')
    expect(kbds).toContain('+')
    expect(kbds).toContain('=')
    expect(wrapper.findAll('kbd.shortcut-help__kbd--gesture').length).toBeGreaterThanOrEqual(8)
    // Sequence joins use an arrow rather than a plus.
    expect(wrapper.findAll('.shortcut-help__join--seq')).toHaveLength(6)
    expect(wrapper.text()).toContain('知道了')
  })

  it('moves focus inside, locks body scroll, and returns focus to the trigger on close', async () => {
    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.textContent = '快捷键与手势'
    document.body.appendChild(trigger)
    trigger.focus()

    const { wrapper } = mountHelp(false)
    useShortcutHelp().open(trigger)
    await flushPromises()

    const closeButton = wrapper.get('button[aria-label="关闭快捷键帮助"]')
    expect(document.activeElement).toBe(closeButton.element)
    expect(document.body.style.overflow).toBe('hidden')

    await closeButton.trigger('click')
    await flushPromises()

    expect(wrapper.find('.shortcut-help').exists()).toBe(false)
    expect(hasOpenModalOverlay()).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(trigger)
  })

  it('closes on Escape, on the overlay and on the done button — but not on panel clicks', async () => {
    const { wrapper, help } = mountHelp()
    await flushPromises()

    const escape = pressEscape()
    await flushPromises()
    expect(escape.defaultPrevented).toBe(true)
    expect(help.isOpen.value).toBe(false)
    expect(wrapper.find('.shortcut-help').exists()).toBe(false)

    help.open()
    await flushPromises()
    await wrapper.get('.shortcut-help__panel').trigger('click')
    expect(help.isOpen.value).toBe(true)

    await wrapper.get('.shortcut-help').trigger('click')
    await flushPromises()
    expect(help.isOpen.value).toBe(false)

    help.open()
    await flushPromises()
    const done = wrapper.findAll('button').find((button) => button.text() === '知道了')
    await done!.trigger('click')
    await flushPromises()
    expect(help.isOpen.value).toBe(false)
    expect(wrapper.find('.shortcut-help').exists()).toBe(false)
  })

  it('shows the Cmd glyph on Apple platforms', async () => {
    const platform = vi.spyOn(window.navigator, 'platform', 'get').mockReturnValue('MacIntel')
    try {
      const { wrapper } = mountHelp()
      await flushPromises()
      const kbds = wrapper.findAll('kbd.shortcut-help__kbd').map((item) => item.text())
      expect(kbds).toContain('⌘')
      expect(kbds).not.toContain('Ctrl')
    } finally {
      platform.mockRestore()
    }
  })

  it('keeps the close button reachable with the keyboard', async () => {
    const { wrapper } = mountHelp()
    await flushPromises()
    const closeButton = wrapper.get('button[aria-label="关闭快捷键帮助"]')
    expect(closeButton.element.tagName).toBe('BUTTON')
    ;(closeButton.element as HTMLElement).focus()
    expect(document.activeElement).toBe(closeButton.element)
  })
})
