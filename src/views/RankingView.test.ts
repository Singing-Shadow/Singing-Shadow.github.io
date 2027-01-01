import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import RankingView from '@/views/RankingView.vue'
import { authorRanking, bookmarkArtworks, likeArtworks, seriesRanking } from '@/data/catalog'
import { mountWithRouter } from '@/test/router'

function firePointer(
  target: EventTarget,
  type: string,
  x: number,
  y: number,
  init: Partial<PointerEventInit> = {},
): void {
  const base = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...init }
  let event: Event
  if (typeof PointerEvent === 'function') {
    event = new PointerEvent(type, {
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      ...base,
    })
  } else {
    event = new MouseEvent(type, base)
    Object.defineProperties(event, {
      pointerId: { value: init.pointerId ?? 1 },
      pointerType: { value: init.pointerType ?? 'touch' },
      isPrimary: { value: init.isPrimary ?? true },
    })
  }
  target.dispatchEvent(event)
}

function swipe(
  target: EventTarget,
  from: [number, number],
  to: [number, number],
  init: Partial<PointerEventInit> = {},
): void {
  firePointer(target, 'pointerdown', from[0], from[1], init)
  firePointer(target, 'pointermove', to[0], to[1], init)
  firePointer(target, 'pointerup', to[0], to[1], init)
}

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

  it('switches boards with horizontal swipes and clamps at both ends', async () => {
    const { wrapper, router } = await mountWithRouter(RankingView, { route: '/ranking' })
    const body = () => wrapper.get('.ranking-page__body').element

    // Swipe left → next board (likes).
    swipe(body(), [320, 420], [180, 420])
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('likes')
    expect(wrapper.get('.ranking-tab.is-active').text()).toContain('点赞榜')
    expect(wrapper.text()).toContain('点赞榜')

    // Swipe right → back to the first board.
    swipe(body(), [180, 420], [320, 420])
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBeUndefined()
    expect(wrapper.get('.ranking-tab.is-active').text()).toContain('收藏榜')

    // Swiping right on the first board does nothing.
    swipe(body(), [180, 420], [320, 420])
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBeUndefined()
    expect(wrapper.get('.ranking-tab.is-active').text()).toContain('收藏榜')
  })

  it('walks the people boards and stops at the last tab', async () => {
    const { wrapper, router } = await mountWithRouter(RankingView, {
      route: '/ranking?tab=authors',
    })
    const body = () => wrapper.get('.ranking-page__body').element

    // An unrelated tab click still works before any gesture.
    const seriesTab = wrapper.findAll('.ranking-tab').find((tab) => tab.text().includes('系列榜'))!
    await seriesTab.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('series')

    // At the last board a left swipe is a no-op.
    swipe(body(), [320, 420], [180, 420])
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('series')
    expect(wrapper.get('.ranking-tab.is-active').text()).toContain('系列榜')

    // Right swipe returns to the authors board.
    swipe(body(), [180, 420], [320, 420])
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBe('authors')
    expect(wrapper.get('.ranking-tab.is-active').text()).toContain('作者榜')
  })

  it('ignores vertical drags, mouse drags and the horizontally scrollable tab bar', async () => {
    const { wrapper, router } = await mountWithRouter(RankingView, { route: '/ranking' })
    const body = wrapper.get('.ranking-page__body').element

    // Mostly vertical: a normal page scroll, not a tab switch.
    swipe(body, [300, 300], [370, 380])
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBeUndefined()

    // Mouse drags never switch boards.
    swipe(body, [320, 420], [160, 420], { pointerType: 'mouse' })
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBeUndefined()
    expect(wrapper.get('.ranking-tab.is-active').text()).toContain('收藏榜')

    // Swiping on the horizontally scrollable tab bar is left to the tab bar.
    const tab = wrapper.findAll('.ranking-tab')[0]!.element
    swipe(tab, [320, 200], [160, 200])
    await flushPromises()
    expect(router.currentRoute.value.query.tab).toBeUndefined()
    expect(wrapper.get('.ranking-tab.is-active').text()).toContain('收藏榜')
  })

  it('keeps taps working: a tap followed by a click still switches the tab', async () => {
    const { wrapper, router } = await mountWithRouter(RankingView, { route: '/ranking' })
    const likes = wrapper.findAll('.ranking-tab').find((tab) => tab.text().includes('点赞榜'))!

    firePointer(likes.element, 'pointerdown', 300, 120)
    firePointer(likes.element, 'pointerup', 300, 120)
    await likes.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query.tab).toBe('likes')
    expect(wrapper.get('.ranking-tab.is-active').text()).toContain('点赞榜')
  })
})
