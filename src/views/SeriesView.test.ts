import { describe, expect, it } from 'vitest'

import SeriesView from '@/views/SeriesView.vue'
import { mountWithRouter } from '@/test/router'

describe('SeriesView', () => {
  it('renders a series hero and all its works', async () => {
    const { wrapper } = await mountWithRouter(SeriesView, { route: '/series/Arcaea' })
    expect(wrapper.get('.series-hero h1').text()).toBe('Arcaea')
    expect(wrapper.text()).toContain('25')
    expect(wrapper.findAll('.artwork-card')).toHaveLength(25)
    expect(wrapper.text()).toContain('其他系列')
  })

  it('sorts works by popularity', async () => {
    const { wrapper } = await mountWithRouter(SeriesView, { route: '/series/Arcaea' })
    const popular = wrapper.findAll('button').find((button) => button.text() === '收藏热度')
    await popular!.trigger('click')
    expect(popular!.attributes('aria-pressed')).toBe('true')
  })

  it('renders the 404 view for unknown series', async () => {
    const { wrapper } = await mountWithRouter(SeriesView, { route: '/series/Nope' })
    expect(wrapper.find('.not-found').exists()).toBe(true)
  })
})
