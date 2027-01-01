import { nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import { resetShortcutHelpForTests, useShortcutHelp } from '@/composables/useShortcutHelp'

describe('useShortcutHelp', () => {
  afterEach(() => {
    resetShortcutHelpForTests()
    document.body.innerHTML = ''
  })

  it('shares one open state across every caller', () => {
    const footer = useShortcutHelp()
    const keyboard = useShortcutHelp()
    expect(footer.isOpen.value).toBe(false)

    footer.open()
    expect(footer.isOpen.value).toBe(true)
    expect(keyboard.isOpen.value).toBe(true)

    keyboard.close()
    expect(footer.isOpen.value).toBe(false)
  })

  it('toggles and ignores a redundant close', () => {
    const help = useShortcutHelp()

    help.close()
    expect(help.isOpen.value).toBe(false)

    help.toggle()
    expect(help.isOpen.value).toBe(true)
    help.toggle()
    expect(help.isOpen.value).toBe(false)
  })

  it('returns focus to the trigger element after closing', async () => {
    const help = useShortcutHelp()
    const trigger = document.createElement('button')
    trigger.textContent = '快捷键与手势'
    document.body.appendChild(trigger)

    help.open(trigger)
    await nextTick()
    expect(help.isOpen.value).toBe(true)

    help.close()
    await nextTick()
    expect(help.isOpen.value).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('does not try to focus when opened by the keyboard', async () => {
    const help = useShortcutHelp()
    const other = document.createElement('button')
    document.body.appendChild(other)
    other.focus()

    help.open()
    help.close()
    await nextTick()
    expect(document.activeElement).toBe(other)
  })

  it('resets for tests', () => {
    const help = useShortcutHelp()
    help.open()
    resetShortcutHelpForTests()
    expect(help.isOpen.value).toBe(false)
  })
})
