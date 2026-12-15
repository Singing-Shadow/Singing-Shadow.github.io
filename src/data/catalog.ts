import authorsRaw from './authors.json'
import artworksRaw from './artworks.json'
import seriesRaw from './series.json'
import statsRaw from './stats.json'
import type { Artwork, AuthorSummary, GalleryStats, SeriesSummary } from './types'
import { ARTWORK_METRICS, rankArtworks, type ArtworkMetric } from '@/lib/ranking'

export const artworks = artworksRaw as Artwork[]
export const authors = authorsRaw as AuthorSummary[]
export const series = seriesRaw as SeriesSummary[]
export const stats = statsRaw as GalleryStats

export const artworksById = new Map(artworks.map((artwork) => [artwork.id, artwork]))
export const authorsByName = new Map(authors.map((author) => [author.name, author]))
export const seriesByName = new Map(series.map((item) => [item.name, item]))

export const newestArtworks = [...artworks].sort((a, b) => b.id - a.id)
export const popularArtworks = [...artworks]
  .filter((artwork) => artwork.popularity > 0)
  .sort((a, b) => b.popularity - a.popularity || b.id - a.id)

export const artworkRankings = Object.fromEntries(
  ARTWORK_METRICS.map((metric) => [metric, rankArtworks(artworks, metric)]),
) as Record<ArtworkMetric, Artwork[]>

export const bookmarkArtworks = artworkRankings.bookmarks
export const likeArtworks = artworkRankings.likes
export const viewArtworks = artworkRankings.views
export const overallArtworks = artworkRankings.overall

export const authorRanking = [...authors].sort(
  (a, b) =>
    (b.bookmarks ?? 0) - (a.bookmarks ?? 0) ||
    (b.likes ?? 0) - (a.likes ?? 0) ||
    b.count - a.count ||
    a.name.localeCompare(b.name, 'zh-CN'),
)

export const seriesRanking = [...series].sort(
  (a, b) =>
    (b.bookmarks ?? 0) - (a.bookmarks ?? 0) ||
    (b.likes ?? 0) - (a.likes ?? 0) ||
    b.count - a.count ||
    a.name.localeCompare(b.name, 'zh-CN'),
)

export const featuredArtworks = artworks.filter((artwork) => [16, 42, 21].includes(artwork.id))

export const tagCounts = artworks.reduce<Map<string, number>>((counts, artwork) => {
  artwork.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1))
  return counts
}, new Map())

export const tagOptions = [...tagCounts.entries()]
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'))

export function getArtwork(id: number | string): Artwork | undefined {
  return artworksById.get(Number(id))
}

export function getAuthor(name: string): AuthorSummary | undefined {
  return authorsByName.get(name)
}

export function getSeries(name: string): SeriesSummary | undefined {
  return seriesByName.get(name)
}

export function artworksByAuthor(name: string): Artwork[] {
  return newestArtworks.filter((artwork) => artwork.author === name)
}

export function artworksBySeries(name: string): Artwork[] {
  return newestArtworks.filter((artwork) => artwork.series === name)
}
