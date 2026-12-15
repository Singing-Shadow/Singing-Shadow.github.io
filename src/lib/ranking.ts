import type { Artwork } from '@/data/types'

export type ArtworkMetric = 'bookmarks' | 'likes' | 'views' | 'overall'

export interface MetricMeta {
  tab: string
  label: string
  description: string
  icon: 'heart' | 'thumb' | 'eye' | 'spark'
}

export const METRIC_META: Record<ArtworkMetric, MetricMeta> = {
  bookmarks: {
    tab: '收藏榜',
    label: 'Pixiv 收藏',
    description: '按 Pixiv 实际书签数排列；没有实际书签数据的旧作品不参与此榜。',
    icon: 'heart',
  },
  likes: {
    tab: '点赞榜',
    label: 'Pixiv 点赞',
    description: '按 Pixiv 实际点赞数排列；喜欢是比收藏更轻、也更即时的心动。',
    icon: 'thumb',
  },
  views: {
    tab: '浏览榜',
    label: 'Pixiv 浏览',
    description: '按 Pixiv 实际浏览数排列；它记录的是被看见的次数。',
    icon: 'eye',
  },
  overall: {
    tab: '综合榜',
    label: '综合热度',
    description:
      '书签 ×1、点赞 ×1.5、浏览 ×0.02，再加上旧作品的标签热度折算。不是官方排名，只是一张私人的热度地图。',
    icon: 'spark',
  },
}

export const ARTWORK_METRICS: ArtworkMetric[] = ['bookmarks', 'likes', 'views', 'overall']

export function overallScore(artwork: Artwork): number {
  const bookmarks = artwork.pixiv?.bookmarks ?? 0
  const likes = artwork.pixiv?.likes ?? 0
  const views = artwork.pixiv?.views ?? 0
  const actual = bookmarks > 0 || likes > 0
  const base = bookmarks + likes * 1.5 + views * 0.02
  // Legacy works only have a tag-derived popularity number; scale it into the
  // same order of magnitude so they still have a place on the overall board.
  return Math.round(actual ? base : artwork.popularity * 0.25)
}

export function metricValue(artwork: Artwork, metric: ArtworkMetric): number {
  switch (metric) {
    case 'bookmarks':
      return artwork.pixiv?.bookmarks ?? 0
    case 'likes':
      return artwork.pixiv?.likes ?? 0
    case 'views':
      return artwork.pixiv?.views ?? 0
    case 'overall':
    default:
      return overallScore(artwork)
  }
}

export function rankArtworks(works: Artwork[], metric: ArtworkMetric): Artwork[] {
  return [...works]
    .map((artwork) => ({ artwork, value: metricValue(artwork, metric) }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value || b.artwork.id - a.artwork.id)
    .map((item) => item.artwork)
}

export function rankedWithValues(
  works: Artwork[],
  metric: ArtworkMetric,
): { artwork: Artwork; value: number }[] {
  return works
    .map((artwork) => ({ artwork, value: metricValue(artwork, metric) }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value || b.artwork.id - a.artwork.id)
}
