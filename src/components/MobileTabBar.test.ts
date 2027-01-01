import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import MobileTabBar from '@/components/MobileTabBar.vue'
import { resetFavoritesForTests, useFavorites } from '@/composables/useFavorites'
import { mountWithRouter } from '@/test/router'

describe('MobileTabBar', () => {
  beforeEach(() => resetFavoritesForTests())

  it('renders the five primary mobile destinations', async () => {
    const { wrapper } = await mountWithRouter(MobileTabBar, { route: '/gallery' })
    const links = wrapper.findAll('.mobile-tabbar__item')
    expect(links.map((link) => link.get('.mobile-tabbar__label').text())).toEqual([
      '首页',
      '画廊',
      '排行',
      '目录',
      '收藏',
    ])
    expect(wrapper.get('.mobile-tabbar').attributes('aria-label')).toBe('移动端主导航')
    expect(links[1]!.classes()).toContain('router-link-active')
    expect(links[0]!.classes()).not.toContain('router-link-active')
  })

  it('marks the active destination for nested work pages only on the section link', async () => {
    const { wrapper } = await mountWithRouter(MobileTabBar, { route: '/works/79' })
    const active = wrapper.findAll('.router-link-active')
    expect(active).toHaveLength(0)
  })

  it('shows the favorites count and describes it accessibly', async () => {
    const favorites = useFavorites()
    favorites.toggle(16)
    favorites.toggle(79)
    const { wrapper } = await mountWithRouter(MobileTabBar, { route: '/favorites' })
    await flushPromises()
    const favoritesLink = wrapper.get('.mobile-tabbar__item--favorites')
    expect(favoritesLink.get('.mobile-tabbar__badge').text()).toBe('2')
    expect(favoritesLink.attributes('aria-label')).toBe('收藏，2 幅')
    expect(favoritesLink.classes()).toContain('router-link-active')
  })

  it('caps large badge counts', async () => {
    const favorites = useFavorites()
    for (let id = 1; id <= 100; id += 1) favorites.toggle(id)
    const { wrapper } = await mountWithRouter(MobileTabBar, { route: '/' })
    expect(wrapper.get('.mobile-tabbar__badge').text()).toBe('99+')
  })
})
