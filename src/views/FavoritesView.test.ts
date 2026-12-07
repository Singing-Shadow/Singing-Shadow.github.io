import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import FavoritesView from '@/views/FavoritesView.vue'
import { resetFavoritesForTests, useFavorites } from '@/composables/useFavorites'
import { resetToastsForTests, useToast } from '@/composables/useToast'
import { mountWithRouter } from '@/test/router'

describe('FavoritesView', () => {
  beforeEach(() => {
    resetFavoritesForTests()
    resetToastsForTests()
  })

  it('shows an empty state', async () => {
    const { wrapper } = await mountWithRouter(FavoritesView, { route: '/favorites' })
    expect(wrapper.find('.empty-state').exists()).toBe(true)
    expect(wrapper.text()).toContain('收藏夹还是空的')
  })

  it('lists saved works and exports them', async () => {
    const favorites = useFavorites()
    favorites.toggle(16)
    favorites.toggle(42)
    const { wrapper } = await mountWithRouter(FavoritesView, { route: '/favorites' })
    expect(wrapper.findAll('.artwork-card')).toHaveLength(2)
    const exportButton = wrapper.findAll('button').find((button) => button.text().includes('导出'))
    await exportButton!.trigger('click')
    expect(useToast().toasts.value.some((toast) => toast.message.includes('导出'))).toBe(true)
  })

  it('clears favorites with undo', async () => {
    const favorites = useFavorites()
    favorites.toggle(16)
    const { wrapper } = await mountWithRouter(FavoritesView, { route: '/favorites' })
    const clear = wrapper.findAll('button').find((button) => button.text().includes('清空收藏'))
    await clear!.trigger('click')
    await flushPromises()
    expect(favorites.count.value).toBe(0)
    expect(wrapper.find('.empty-state').exists()).toBe(true)

    useToast().toasts.value[0]?.action?.run()
    await flushPromises()
    expect(favorites.count.value).toBe(1)
    expect(wrapper.findAll('.artwork-card')).toHaveLength(1)
  })
})
