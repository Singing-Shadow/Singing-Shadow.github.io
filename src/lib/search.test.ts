import { describe, expect, it } from 'vitest'

import { artworks } from '@/data/catalog'
import type { GalleryFilters } from '@/data/types'
import { filterArtworks, highlightSegments, searchArtworks, sortArtworks } from '@/lib/search'

const base: GalleryFilters = {
  query: '',
  series: '',
  author: '',
  tag: '',
  sort: 'latest',
  favoritesOnly: false,
}

describe('searchArtworks', () => {
  it('returns every artwork for an empty query', () => {
    expect(searchArtworks(artworks, '').length).toBe(artworks.length)
  })

  it('scores title matches above tag-only matches', () => {
    const hits = searchArtworks(artworks, 'Tempest')
    expect(hits[0]?.artwork.title).toBe('Tempest')
    expect(hits[0]?.score).toBeGreaterThan(20)
  })

  it('matches authors case-insensitively', () => {
    const hits = searchArtworks(artworks, 'miyu')
    expect(hits.length).toBeGreaterThan(10)
    expect(hits.every((hit) => hit.artwork.author === 'MiyU')).toBe(true)
  })

  it('requires all whitespace-separated tokens', () => {
    expect(searchArtworks(artworks, 'miyu arcaea').length).toBeGreaterThan(0)
    expect(searchArtworks(artworks, 'miyu nonexistenttoken').length).toBe(0)
  })
})

describe('filterArtworks', () => {
  it('filters by series, author and tag together', () => {
    const result = filterArtworks(
      artworks,
      { ...base, series: 'Arcaea', author: 'MiyU', tag: '女孩子' },
      new Set(),
    )
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((artwork) => artwork.series === 'Arcaea')).toBe(true)
    expect(result.every((artwork) => artwork.author === 'MiyU')).toBe(true)
    expect(result.every((artwork) => artwork.tags.includes('女孩子'))).toBe(true)
  })

  it('only returns favorites when favoritesOnly is true', () => {
    const ids = new Set([16, 42])
    const result = filterArtworks(artworks, { ...base, favoritesOnly: true }, ids)
    expect(result.map((artwork) => artwork.id).sort()).toEqual([16, 42])
  })

  it('returns relevance order for a query with the default sort', () => {
    const result = filterArtworks(artworks, { ...base, query: 'mika pikazo' }, new Set())
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((artwork) => artwork.author === 'Mika Pikazo')).toBe(true)
  })

  it('applies popularity and title sorting', () => {
    const popular = filterArtworks(artworks, { ...base, sort: 'popular' }, new Set())
    expect(popular[0]?.popularity).toBeGreaterThanOrEqual(popular[1]?.popularity ?? 0)

    const titled = filterArtworks(artworks, { ...base, sort: 'title' }, new Set())
    const sortedCopy = [...titled].sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
    expect(titled.map((artwork) => artwork.id)).toEqual(sortedCopy.map((artwork) => artwork.id))
  })

  it('sorts oldest first by id', () => {
    const oldest = sortArtworks(artworks, 'oldest')
    expect(oldest[0]?.id).toBe(1)
  })
})

describe('highlightSegments', () => {
  it('splits matching text into highlighted segments', () => {
    const segments = highlightSegments('MiyU works', 'miyu')
    expect(segments[0]).toEqual({ text: 'MiyU', match: true })
    expect(segments.map((segment) => segment.text).join('')).toBe('MiyU works')
  })

  it('returns the original text when no query is provided', () => {
    expect(highlightSegments('Hello', '')).toEqual([{ text: 'Hello', match: false }])
  })

  it('escapes regular-expression characters in the query', () => {
    expect(() => highlightSegments('a+b', '+')).not.toThrow()
  })
})
