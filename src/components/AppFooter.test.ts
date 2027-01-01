import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import AppFooter from '@/components/AppFooter.vue'
import { resetShortcutHelpForTests, useShortcutHelp } from '@/composables/useShortcutHelp'
import { mountWithRouter } from '@/test/router'

describe('AppFooter', () => {
  beforeEach(() => resetShortcutHelpForTests())
  afterEach(() => resetShortcutHelpForTests())

  it('opens the shortcut & gesture help from its footer button', async () => {
    const { wrapper } = await mountWithRouter(AppFooter)
    expect(wrapper.find('.site-footer').exists()).toBe(true)

    const trigger = wrapper.get('.site-footer__shortcut')
    expect(trigger.attributes('type')).toBe('button')
    expect(trigger.attributes('aria-haspopup')).toBe('dialog')
    expect(trigger.text()).toContain('快捷键与手势')
    expect(trigger.findAll('kbd')).toHaveLength(1)

    await trigger.trigger('click')
    expect(useShortcutHelp().isOpen.value).toBe(true)

    useShortcutHelp().close()
    await flushPromises()
    expect(useShortcutHelp().isOpen.value).toBe(false)
    // Closing hands focus back to the trigger that opened the overlay.
    expect(document.activeElement).toBe(trigger.element)
  })
})
