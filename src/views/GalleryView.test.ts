import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import GalleryView from '@/views/GalleryView.vue'
import { resetFavoritesForTests } from '@/composables/useFavorites'
import { mountWithRouter } from '@/test/router'

describe('GalleryView', () => {
  beforeEach(() => resetFavoritesForTests())

  it('renders the first page and loads more', async () => {
    const { wrapper } = await mountWithRouter(GalleryView, { route: '/gallery' })
    expect(wrapper.findAll('.artwork-card')).toHaveLength(18)
    expect(wrapper.text()).toContain('显示')
    const more = wrapper.findAll('button').find((button) => button.text().includes('再加载'))
    await more!.trigger('click')
    expect(wrapper.findAll('.artwork-card')).toHaveLength(36)
  })

  it('hydrates filters from the URL', async () => {
    const { wrapper } = await mountWithRouter(GalleryView, {
      route: '/gallery?series=Arcaea',
    })
    expect(wrapper.text()).toContain('25')
    expect(wrapper.findAll('.artwork-card')).toHaveLength(18)
    expect(wrapper.get('.filter-bar__series .chip[aria-pressed="true"]').text()).toContain('Arcaea')
  })

  it('filters by series through the UI and syncs the URL', async () => {
    const { wrapper, router } = await mountWithRouter(GalleryView, { route: '/gallery' })
    const arcaea = wrapper
      .findAll('.filter-bar__series .chip')
      .find((chip) => chip.text().includes('Arcaea'))
    await arcaea!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.series).toBe('Arcaea')
    expect(wrapper.text()).toContain('25')
  })

  it('shows an empty state for an impossible query', async () => {
    const { wrapper } = await mountWithRouter(GalleryView, {
      route: '/gallery?q=zzzz-not-found',
    })
    expect(wrapper.find('.empty-state').exists()).toBe(true)
    const reset = wrapper.findAll('button').find((button) => button.text() === '清空筛选')
    await reset!.trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.artwork-card')).toHaveLength(18)
  })

  it('switches to the list view', async () => {
    const { wrapper } = await mountWithRouter(GalleryView, { route: '/gallery' })
    await wrapper.get('button[aria-label="列表视图"]').trigger('click')
    expect(wrapper.findAll('.artwork-row')).toHaveLength(18)
  })

  it('shows the favorites filter as empty when nothing is saved', async () => {
    const { wrapper } = await mountWithRouter(GalleryView, { route: '/gallery?fav=1' })
    expect(wrapper.find('.empty-state').exists()).toBe(true)
  })
})
