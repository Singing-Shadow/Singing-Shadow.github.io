import { describe, expect, it } from 'vitest'
import type { LocationQuery } from 'vue-router'

import {
  activeFilterCount,
  DEFAULT_FILTERS,
  filtersFromQuery,
  queryFromFilters,
  SORT_LABELS,
} from '@/lib/gallery-query'

describe('gallery query parsing', () => {
  it('reads simple string filters', () => {
    expect(
      filtersFromQuery({
        q: 'miyu',
        series: 'Arcaea',
        author: 'MiyU',
        tag: '女孩子',
        sort: 'popular',
      }),
    ).toEqual({
      query: 'miyu',
      series: 'Arcaea',
      author: 'MiyU',
      tag: '女孩子',
      sort: 'popular',
      favoritesOnly: false,
    })
  })

  it('reads array values and invalid sorts', () => {
    const filters = filtersFromQuery({ q: ['first', 'second'], sort: 'unknown' })
    expect(filters.query).toBe('first')
    expect(filters.sort).toBe('latest')
  })

  it('parses the favorites flag and ignores empty values', () => {
    expect(filtersFromQuery({ fav: '1', q: '' })).toEqual({
      ...DEFAULT_FILTERS,
      favoritesOnly: true,
    })
  })

  it('round-trips filters into a query object', () => {
    const filters = {
      ...DEFAULT_FILTERS,
      query: 'tempest',
      series: 'Arcaea',
      tag: '女孩子',
      sort: 'popular' as const,
      favoritesOnly: true,
    }
    expect(queryFromFilters(filters)).toEqual({
      q: 'tempest',
      series: 'Arcaea',
      tag: '女孩子',
      sort: 'popular',
      fav: '1',
    })
    expect(filtersFromQuery(queryFromFilters(filters) as LocationQuery)).toEqual(filters)
  })

  it('omits default values from the query string', () => {
    expect(queryFromFilters(DEFAULT_FILTERS)).toEqual({})
  })

  it('counts active filters', () => {
    expect(activeFilterCount(DEFAULT_FILTERS)).toBe(0)
    expect(
      activeFilterCount({ ...DEFAULT_FILTERS, query: 'x', series: 'Arcaea', favoritesOnly: true }),
    ).toBe(3)
  })

  it('exposes Chinese sort labels', () => {
    expect(Object.keys(SORT_LABELS)).toEqual(['latest', 'oldest', 'popular', 'title'])
  })
})
