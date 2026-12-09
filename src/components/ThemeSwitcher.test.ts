import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import { resetThemeForTests, useTheme } from '@/composables/useTheme'

describe('ThemeSwitcher', () => {
  beforeEach(() => resetThemeForTests())

  it('opens the theme menu and lists all themes', async () => {
    const wrapper = mount(ThemeSwitcher, { attachTo: document.body })
    const button = wrapper.get('.theme-switcher')
    expect(button.attributes('aria-expanded')).toBe('false')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('.theme-menu__option')).toHaveLength(4)
    expect(wrapper.text()).toContain('樱花粉')
  })

  it('switches to the sakura theme', async () => {
    const wrapper = mount(ThemeSwitcher, { attachTo: document.body })
    await wrapper.get('.theme-switcher').trigger('click')
    const sakura = wrapper
      .findAll('.theme-menu__option')
      .find((option) => option.text().includes('樱花粉'))
    await sakura!.trigger('click')
    await nextTick()
    expect(useTheme().preference.value).toBe('sakura')
    expect(document.documentElement.dataset.theme).toBe('sakura')
    expect(wrapper.find('.theme-menu').exists()).toBe(false)
  })

  it('closes with Escape', async () => {
    const wrapper = mount(ThemeSwitcher, { attachTo: document.body })
    await wrapper.get('.theme-switcher').trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(wrapper.find('.theme-menu').exists()).toBe(false)
  })
})
