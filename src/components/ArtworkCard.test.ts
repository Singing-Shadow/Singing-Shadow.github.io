import { describe, expect, it } from 'vitest'

import ArtworkCard from '@/components/ArtworkCard.vue'
import { resetFavoritesForTests, useFavorites } from '@/composables/useFavorites'
import { getArtwork } from '@/data/catalog'
import { mountWithRouter } from '@/test/router'

const artwork = getArtwork(16)!

describe('ArtworkCard', () => {
  it('renders metadata and highlights the query in the title', async () => {
    const { wrapper } = await mountWithRouter(ArtworkCard, {
      props: { artwork, query: 'SHE' },
    })
    expect(wrapper.text()).toContain(artwork.author)
    expect(wrapper.text()).toContain(artwork.series)
    expect(wrapper.find('mark').text()).toBe('SHE')
    expect(wrapper.find('a.artwork-card__media').attributes('aria-label')).toContain(artwork.title)
  })

  it('shows a multi-image badge', async () => {
    const multi = getArtwork(59)!
    const { wrapper } = await mountWithRouter(ArtworkCard, { props: { artwork: multi } })
    expect(wrapper.get('.artwork-card__multi').text()).toContain('4')
  })

  it('shows popularity when available', async () => {
    const { wrapper } = await mountWithRouter(ArtworkCard, { props: { artwork } })
    expect(wrapper.find('.artwork-card__pop').text()).toContain('4.9 万')
  })

  it('hides the popularity badge for unranked works', async () => {
    const { wrapper } = await mountWithRouter(ArtworkCard, {
      props: { artwork: getArtwork(55)! },
    })
    expect(wrapper.find('.artwork-card__pop').exists()).toBe(false)
  })

  it('pins a favorite from the favorites grid', async () => {
    resetFavoritesForTests()
    const favorites = useFavorites()
    favorites.toggle(artwork.id)
    const { wrapper } = await mountWithRouter(ArtworkCard, {
      props: { artwork, pinnable: true },
    })
    const pin = wrapper.get('.artwork-card__pin')
    expect(pin.attributes('aria-pressed')).toBe('false')
    await pin.trigger('click')
    expect(favorites.isPinned(artwork.id)).toBe(true)
    expect(wrapper.get('.artwork-card__pin').attributes('aria-pressed')).toBe('true')
    await wrapper.get('.artwork-card__pin').trigger('click')
    expect(favorites.isPinned(artwork.id)).toBe(false)
    resetFavoritesForTests()
  })
})
