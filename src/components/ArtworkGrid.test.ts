import { describe, expect, it } from 'vitest'

import ArtworkGrid from '@/components/ArtworkGrid.vue'
import ArtworkRow from '@/components/ArtworkRow.vue'
import { artworks, getArtwork } from '@/data/catalog'
import { formatPopularity } from '@/lib/format'
import { mountWithRouter } from '@/test/router'

const works = artworks.slice(0, 3)

describe('ArtworkGrid', () => {
  it('renders grid cards', async () => {
    const { wrapper } = await mountWithRouter(ArtworkGrid, { props: { works, query: '' } })
    expect(wrapper.findAll('.artwork-card')).toHaveLength(3)
    expect(wrapper.find('.artwork-list').exists()).toBe(false)
  })

  it('renders list rows with a header', async () => {
    const { wrapper } = await mountWithRouter(ArtworkGrid, {
      props: { works, view: 'list', query: '' },
    })
    expect(wrapper.findAll('.artwork-row')).toHaveLength(3)
    expect(wrapper.find('.artwork-list__head').exists()).toBe(true)
  })

  it('renders the image-free text table', async () => {
    const { wrapper } = await mountWithRouter(ArtworkGrid, {
      props: { works, view: 'text', query: '' },
    })
    expect(wrapper.find('.text-table').exists()).toBe(true)
    expect(wrapper.findAll('.text-table__row')).toHaveLength(3)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('.artwork-card').exists()).toBe(false)
  })
})

describe('ArtworkRow', () => {
  it('renders a rank and hides tag chips in ranked mode', async () => {
    const { wrapper } = await mountWithRouter(ArtworkRow, {
      props: { artwork: getArtwork(16)!, rank: 1, showTags: true },
    })
    expect(wrapper.get('.artwork-row__rank').text()).toBe('01')
    expect(wrapper.find('.artwork-row__tags').exists()).toBe(false)
    expect(wrapper.text()).toContain('4.9 万')
  })

  it('renders tags in the normal list layout', async () => {
    const { wrapper } = await mountWithRouter(ArtworkRow, {
      props: { artwork: getArtwork(16)!, showTags: true },
    })
    expect(wrapper.find('.artwork-row__tags').exists()).toBe(true)
    expect(wrapper.text()).toContain('solo exhibition')
  })

  it('can hide tags', async () => {
    const { wrapper } = await mountWithRouter(ArtworkRow, {
      props: { artwork: getArtwork(16)!, showTags: false },
    })
    expect(wrapper.find('.artwork-row__tags').exists()).toBe(false)
  })

  it('shows the selected ranking metric', async () => {
    const work = getArtwork(164)!
    const bookmarks = await mountWithRouter(ArtworkRow, {
      props: { artwork: work, rank: 1, metric: 'bookmarks' },
    })
    expect(bookmarks.wrapper.get('.artwork-row__pop').text()).toContain(
      formatPopularity(work.pixiv!.bookmarks),
    )
    const likes = await mountWithRouter(ArtworkRow, {
      props: { artwork: work, rank: 1, metric: 'likes' },
    })
    expect(likes.wrapper.get('.artwork-row__pop').text()).toContain(
      formatPopularity(work.pixiv!.likes ?? 0),
    )
  })
})
