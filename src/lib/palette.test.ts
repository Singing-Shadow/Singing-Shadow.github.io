import { describe, expect, it } from 'vitest'

import { searchCatalog } from '@/lib/palette'

describe('searchCatalog', () => {
  it('returns empty groups for an empty query', () => {
    expect(searchCatalog('')).toEqual({ works: [], authors: [], series: [], tags: [] })
  })

  it('finds works, authors, series and tags', () => {
    const result = searchCatalog('miyu')
    expect(result.works.length).toBeGreaterThan(0)
    expect(result.authors[0]?.name).toBe('MiyU')
    expect(result.series.length).toBe(0)
    expect(result.tags.length).toBe(0)
  })

  it('matches series names and tags', () => {
    const arcaea = searchCatalog('arcaea')
    expect(arcaea.works.length).toBeGreaterThan(0)
    expect(arcaea.series[0]?.name).toBe('Arcaea')
    expect(arcaea.tags.some((tag) => tag.name === 'Arcaea')).toBe(true)

    const tag = searchCatalog('女孩子')
    expect(tag.tags[0]?.name).toBe('女孩子')
  })

  it('limits works to eight results', () => {
    expect(searchCatalog('a').works.length).toBeLessThanOrEqual(8)
  })
})
