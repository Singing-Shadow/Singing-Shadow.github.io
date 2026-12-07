import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import AppHeader from '@/components/AppHeader.vue'
import { resetFavoritesForTests, useFavorites } from '@/composables/useFavorites'
import { resetSearchPaletteForTests, useSearchPalette } from '@/composables/useSearchPalette'
import { mountWithRouter } from '@/test/router'

describe('AppHeader', () => {
  beforeEach(() => {
    resetFavoritesForTests()
    resetSearchPaletteForTests()
  })

  it('renders navigation and the favorites count', async () => {
    useFavorites().toggle(16)
    const { wrapper } = await mountWithRouter(AppHeader)
    expect(wrapper.text()).toContain('画廊')
    expect(wrapper.text()).toContain('排行榜')
    expect(wrapper.text()).toContain('关于')
    expect(wrapper.get('.site-nav__badge').text()).toBe('1')
  })

  it('opens the search palette', async () => {
    const { wrapper } = await mountWithRouter(AppHeader)
    await wrapper.get('.search-trigger').trigger('click')
    expect(useSearchPalette().isOpen.value).toBe(true)
  })

  it('opens and closes the mobile menu', async () => {
    const { wrapper } = await mountWithRouter(AppHeader)
    const toggle = wrapper.get('.menu-toggle')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('.mobile-menu').exists()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(wrapper.find('.mobile-menu').exists()).toBe(false)
  })

  it('closes the menu after navigation', async () => {
    const { wrapper, router } = await mountWithRouter(AppHeader)
    await wrapper.get('.menu-toggle').trigger('click')
    await router.push('/gallery')
    await flushPromises()
    expect(wrapper.find('.mobile-menu').exists()).toBe(false)
  })
})
