import type { LocationQuery, LocationQueryRaw } from 'vue-router'

import type { GalleryFilters, SortMode } from '@/data/types'

export const DEFAULT_FILTERS: GalleryFilters = {
  query: '',
  series: '',
  author: '',
  tag: '',
  sort: 'latest',
  favoritesOnly: false,
}

const SORTS: SortMode[] = ['latest', 'oldest', 'popular', 'title']

export function filtersFromQuery(query: LocationQuery): GalleryFilters {
  const pick = (key: string): string => {
    const value = query[key]
    if (Array.isArray(value)) return value[0] ?? ''
    return typeof value === 'string' ? value : ''
  }
  const sort = pick('sort') as SortMode
  return {
    query: pick('q').slice(0, 120),
    series: pick('series').slice(0, 80),
    author: pick('author').slice(0, 80),
    tag: pick('tag').slice(0, 80),
    sort: SORTS.includes(sort) ? sort : 'latest',
    favoritesOnly: pick('fav') === '1',
  }
}

export function queryFromFilters(filters: GalleryFilters): LocationQueryRaw {
  const query: LocationQueryRaw = {}
  if (filters.query.trim()) query.q = filters.query.trim()
  if (filters.series) query.series = filters.series
  if (filters.author) query.author = filters.author
  if (filters.tag) query.tag = filters.tag
  if (filters.sort !== 'latest') query.sort = filters.sort
  if (filters.favoritesOnly) query.fav = '1'
  return query
}

export function activeFilterCount(filters: GalleryFilters): number {
  let count = 0
  if (filters.query.trim()) count += 1
  if (filters.series) count += 1
  if (filters.author) count += 1
  if (filters.tag) count += 1
  if (filters.favoritesOnly) count += 1
  return count
}

export const SORT_LABELS: Record<SortMode, string> = {
  latest: '最近收录',
  oldest: '最早收录',
  popular: '收藏热度',
  title: '标题排序',
}
