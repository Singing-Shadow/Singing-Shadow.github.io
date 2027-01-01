import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import FontSwitcher from '@/components/FontSwitcher.vue'
import { resetFontsForTests, useFont } from '@/composables/useFont'
import { mountWithRouter } from '@/test/router'

describe('FontSwitcher', () => {
  beforeEach(() => resetFontsForTests())

  it('opens a menu with presets and both font roles', async () => {
    const { wrapper } = await mountWithRouter(FontSwitcher)
    await wrapper.get('.font-switcher').trigger('click')
    expect(wrapper.findAll('.font-menu__preset')).toHaveLength(6)
    expect(wrapper.findAll('.font-menu__option')).toHaveLength(12)
    expect(wrapper.text()).toContain('标题字体')
    expect(wrapper.text()).toContain('正文字体')
  })

  it('switches heading and body fonts independently', async () => {
    const { wrapper } = await mountWithRouter(FontSwitcher)
    await wrapper.get('.font-switcher').trigger('click')
    const options = wrapper.findAll('.font-menu__option')
    const displaySerif = options.find(
      (option) =>
        option.text().includes('书卷宋体') && option.attributes('aria-pressed') === 'false',
    )
    await displaySerif!.trigger('click')
    await nextTick()
    expect(useFont().displayFont.value).toBe('serif')
    expect(document.documentElement.dataset.fontDisplay).toBe('serif')
    // Body font stays independent.
    expect(useFont().uiFont.value).toBe('sans')
  })

  it('applies a preset and closes the menu', async () => {
    const { wrapper } = await mountWithRouter(FontSwitcher)
    await wrapper.get('.font-switcher').trigger('click')
    const preset = wrapper
      .findAll('.font-menu__preset')
      .find((item) => item.text().includes('手账'))
    await preset!.trigger('click')
    await nextTick()
    expect(useFont().uiFont.value).toBe('kai')
    expect(useFont().displayFont.value).toBe('kai')
    expect(wrapper.find('.font-menu').exists()).toBe(false)
  })

  it('closes with Escape and restores focus to the trigger', async () => {
    const { wrapper } = await mountWithRouter(FontSwitcher)
    await wrapper.get('.font-switcher').trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(wrapper.find('.font-menu').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('.font-switcher').element)
  })

  it('closes when the route changes', async () => {
    const { wrapper, router } = await mountWithRouter(FontSwitcher, { route: '/' })
    await wrapper.get('.font-switcher').trigger('click')
    expect(wrapper.find('.font-menu').exists()).toBe(true)
    await router.push('/gallery')
    await flushPromises()
    expect(wrapper.find('.font-menu').exists()).toBe(false)
  })
})
