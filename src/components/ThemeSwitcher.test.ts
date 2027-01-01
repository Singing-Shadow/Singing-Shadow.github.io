import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import { resetThemeForTests, useTheme } from '@/composables/useTheme'
import { mountWithRouter } from '@/test/router'

describe('ThemeSwitcher', () => {
  beforeEach(() => resetThemeForTests())

  it('opens the theme menu and lists all themes plus system', async () => {
    const { wrapper } = await mountWithRouter(ThemeSwitcher)
    const button = wrapper.get('.theme-switcher')
    expect(button.attributes('aria-expanded')).toBe('false')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('.theme-menu__option')).toHaveLength(9)
    expect(wrapper.text()).toContain('樱花粉')
    expect(wrapper.text()).toContain('海盐')
    expect(wrapper.text()).toContain('墨纸')
    expect(wrapper.find('.theme-menu__option .theme-menu__swatch').exists()).toBe(true)
  })

  it('switches palettes and persists the selection', async () => {
    const { wrapper } = await mountWithRouter(ThemeSwitcher)
    await wrapper.get('.theme-switcher').trigger('click')
    const ocean = wrapper
      .findAll('.theme-menu__option')
      .find((option) => option.text().includes('海盐'))
    await ocean!.trigger('click')
    await nextTick()
    expect(useTheme().preference.value).toBe('ocean')
    expect(document.documentElement.dataset.theme).toBe('ocean')
    expect(wrapper.find('.theme-menu').exists()).toBe(false)
  })

  it('switches back to the default sakura theme', async () => {
    const { wrapper } = await mountWithRouter(ThemeSwitcher)
    await wrapper.get('.theme-switcher').trigger('click')
    const sakura = wrapper
      .findAll('.theme-menu__option')
      .find((option) => option.text().includes('樱花粉'))
    await sakura!.trigger('click')
    await nextTick()
    expect(useTheme().preference.value).toBe('sakura')
    expect(document.documentElement.dataset.theme).toBe('sakura')
  })

  it('closes with Escape', async () => {
    const { wrapper } = await mountWithRouter(ThemeSwitcher)
    await wrapper.get('.theme-switcher').trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(wrapper.find('.theme-menu').exists()).toBe(false)
  })

  it('closes when the route changes', async () => {
    const { wrapper, router } = await mountWithRouter(ThemeSwitcher, { route: '/' })
    await wrapper.get('.theme-switcher').trigger('click')
    expect(wrapper.find('.theme-menu').exists()).toBe(true)
    await router.push('/gallery')
    await flushPromises()
    expect(wrapper.find('.theme-menu').exists()).toBe(false)
  })
})
