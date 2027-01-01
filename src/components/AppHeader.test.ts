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

  it('renders the mobile bottom navigation instead of a drawer', async () => {
    const { wrapper } = await mountWithRouter(AppHeader, { route: '/gallery' })
    expect(wrapper.find('.mobile-tabbar').exists()).toBe(true)
    expect(wrapper.findAll('.mobile-tabbar__item')).toHaveLength(5)
    expect(wrapper.find('.menu-toggle').exists()).toBe(false)
  })
})
