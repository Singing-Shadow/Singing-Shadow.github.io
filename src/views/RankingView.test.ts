import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import RankingView from '@/views/RankingView.vue'
import { authorRanking, bookmarkArtworks, likeArtworks, seriesRanking } from '@/data/catalog'
import { mountWithRouter } from '@/test/router'

describe('RankingView', () => {
  it('defaults to the Pixiv bookmark board and renders podium plus rows', async () => {
    const { wrapper } = await mountWithRouter(RankingView, { route: '/ranking' })
    expect(wrapper.findAll('.podium__item')).toHaveLength(3)
    expect(wrapper.findAll('.artwork-row')).toHaveLength(bookmarkArtworks.length - 3)
    expect(wrapper.text()).toContain('排行榜')
    expect(wrapper.text()).toContain('收藏榜')
    if (bookmarkArtworks[0]) {
      expect(wrapper.get('.podium__title').text()).toBe(bookmarkArtworks[0].title)
    }
  })

  it('switches to the Pixiv likes board through the tab bar', async () => {
    const { wrapper, router } = await mountWithRouter(RankingView, { route: '/ranking' })
    const likes = wrapper.findAll('.ranking-tab').find((tab) => tab.text().includes('点赞榜'))
    await likes!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('likes')
    expect(wrapper.findAll('.podium__item')).toHaveLength(3)
    expect(wrapper.findAll('.artwork-row')).toHaveLength(likeArtworks.length - 3)
    if (likeArtworks[0]) {
      expect(wrapper.get('.podium__title').text()).toBe(likeArtworks[0].title)
    }
  })

  it('opens the overall board from the query string', async () => {
    const { wrapper } = await mountWithRouter(RankingView, { route: '/ranking?tab=overall' })
    expect(wrapper.findAll('.podium__item')).toHaveLength(3)
    expect(wrapper.text()).toContain('综合榜')
    expect(wrapper.text()).toContain('综合热度')
  })

  it('renders the author and series boards with top three cards and a list', async () => {
    const { wrapper } = await mountWithRouter(RankingView, { route: '/ranking?tab=authors' })
    const rankedAuthors = authorRanking.filter(
      (author) => (author.bookmarks ?? 0) + (author.likes ?? 0) > 0,
    )
    expect(wrapper.findAll('.people-card')).toHaveLength(3)
    expect(wrapper.findAll('.people-row')).toHaveLength(rankedAuthors.length - 3)
    expect(wrapper.text()).toContain('作者榜')

    const series = wrapper.findAll('.ranking-tab').find((tab) => tab.text().includes('系列榜'))
    await series!.trigger('click')
    await flushPromises()
    const rankedSeries = seriesRanking.filter(
      (item) => (item.bookmarks ?? 0) + (item.likes ?? 0) > 0,
    )
    expect(wrapper.findAll('.people-card')).toHaveLength(3)
    expect(wrapper.findAll('.people-row')).toHaveLength(rankedSeries.length - 3)
    expect(wrapper.text()).toContain('系列榜')
  })
})
