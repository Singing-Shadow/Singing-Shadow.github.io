import { authors, series, tagCounts, artworks } from '@/data/catalog'
import type { Artwork } from '@/data/types'
import { normalize, scoreArtwork } from './search'

export interface PaletteData {
  works: Artwork[]
  authors: { name: string; count: number }[]
  series: { name: string; count: number }[]
  tags: { name: string; count: number }[]
}

export function searchCatalog(query: string): PaletteData {
  const term = normalize(query.trim())
  if (!term) return { works: [], authors: [], series: [], tags: [] }

  const works = artworks
    .map((artwork) => ({ artwork, score: scoreArtwork(artwork, query) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((hit) => hit.artwork)

  const matchedAuthors = authors
    .filter((author) => normalize(author.name).includes(term))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((author) => ({ name: author.name, count: author.count }))

  const matchedSeries = series
    .filter((item) => normalize(item.name).includes(term))
    .slice(0, 4)
    .map((item) => ({ name: item.name, count: item.count }))

  const matchedTags = [...tagCounts.entries()]
    .filter(([tag]) => normalize(tag).includes(term))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }))

  return { works, authors: matchedAuthors, series: matchedSeries, tags: matchedTags }
}
