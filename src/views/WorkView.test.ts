import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import WorkView from '@/views/WorkView.vue'
import { resetFavoritesForTests } from '@/composables/useFavorites'
import { resetToastsForTests } from '@/composables/useToast'
import { mountWithRouter } from '@/test/router'

describe('WorkView', () => {
  beforeEach(() => {
    resetFavoritesForTests()
    resetToastsForTests()
  })

  it('renders a multi-image work with metadata and related works', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/59' })
    expect(wrapper.get('.work-info__title').text()).toBe('Charlotte')
    expect(wrapper.findAll('.work-stage__thumb')).toHaveLength(4)
    expect(wrapper.text()).toContain('友利奈緒')
    expect(wrapper.findAll('.artwork-card').length).toBeGreaterThan(0)
    expect(wrapper.text()).toContain('上一幅')
    expect(wrapper.text()).toContain('下一幅')
  })

  it('opens the lightbox and download dialog', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/1' })
    await wrapper.get('.work-stage__main').trigger('click')
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(true)

    const download = wrapper.findAll('button').find((button) => button.text() === '下载')
    await download!.trigger('click')
    await flushPromises()
    expect(wrapper.find('.download-dialog').exists()).toBe(true)
  })

  it('favorites and copies a link', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/16' })
    const favorite = wrapper.get('[data-testid="favorite-button"]')
    await favorite.trigger('click')
    expect(favorite.attributes('aria-pressed')).toBe('true')

    await wrapper.get('button[aria-label="复制链接"]').trigger('click')
    await flushPromises()
    expect(navigator.clipboard.writeText).toHaveBeenCalled()
  })

  it('renders the 404 view for an unknown work', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/999' })
    expect(wrapper.find('.not-found').exists()).toBe(true)
  })
})
