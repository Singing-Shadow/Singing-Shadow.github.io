import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import HomeView from '@/views/HomeView.vue'
import { stats } from '@/data/catalog'
import { mountWithRouter } from '@/test/router'

describe('HomeView', () => {
  it('renders the hero, spotlight, ranking, series and recent works', async () => {
    const { wrapper } = await mountWithRouter(HomeView, { route: '/' })
    expect(wrapper.get('.hero__title').text()).toContain('把喜欢的画')
    expect(wrapper.findAll('.spotlight-card')).toHaveLength(3)
    expect(wrapper.findAll('.ranking-list .artwork-row')).toHaveLength(5)
    expect(wrapper.findAll('.series-card')).toHaveLength(10)
    expect(wrapper.findAll('.artwork-card')).toHaveLength(8)
    expect(wrapper.find('.random-pick').exists()).toBe(true)
    expect(wrapper.text()).toContain('今日随机推荐')
    expect(wrapper.text()).toContain('VIIM')
    expect(wrapper.text()).toContain(String(stats.artworks))
  })

  it('navigates to a random artwork', async () => {
    const { wrapper, router } = await mountWithRouter(HomeView, { route: '/' })
    const random = wrapper.findAll('button').find((button) => button.text().includes('随机看一幅'))
    await random!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('work')
  })
})
