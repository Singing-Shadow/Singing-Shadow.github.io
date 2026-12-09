import { describe, expect, it } from 'vitest'

import RankingView from '@/views/RankingView.vue'
import { popularArtworks } from '@/data/catalog'
import { mountWithRouter } from '@/test/router'

describe('RankingView', () => {
  it('renders the podium and the remaining ranked rows', async () => {
    const { wrapper } = await mountWithRouter(RankingView, { route: '/ranking' })
    expect(wrapper.findAll('.podium__item')).toHaveLength(3)
    expect(wrapper.findAll('.artwork-row')).toHaveLength(popularArtworks.length - 3)
    expect(wrapper.text()).toContain('热度榜')
    expect(wrapper.text()).toContain('白夜')
  })
})
