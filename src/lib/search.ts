import type { Artwork, GalleryFilters, SortMode } from '@/data/types'

export function normalize(text: string): string {
  return text.normalize('NFKC').toLocaleLowerCase('zh-CN')
}

export function tokenize(query: string): string[] {
  return normalize(query)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean)
    .slice(0, 8)
}

export interface SearchHit {
  artwork: Artwork
  score: number
}

export function scoreArtwork(artwork: Artwork, query: string): number {
  const tokens = tokenize(query)
  if (tokens.length === 0) return 0

  const title = normalize(artwork.title)
  const author = normalize(artwork.author)
  const series = normalize(artwork.series)
  const tags = artwork.tags.map(normalize)

  let total = 0
  for (const token of tokens) {
    let tokenScore = 0
    if (title === token) tokenScore += 24
    else if (title.startsWith(token)) tokenScore += 16
    else if (title.includes(token)) tokenScore += 10

    if (author === token) tokenScore += 18
    else if (author.startsWith(token)) tokenScore += 12
    else if (author.includes(token)) tokenScore += 8

    if (series.includes(token)) tokenScore += 5

    const tagMatches = tags.filter((tag) => tag.includes(token)).length
    if (tagMatches > 0) tokenScore += Math.min(8, 3 + tagMatches)

    if (tokenScore === 0) return 0
    total += tokenScore
  }

  return total
}

export function searchArtworks(artworks: Artwork[], query: string): SearchHit[] {
  if (!query.trim()) return artworks.map((artwork) => ({ artwork, score: 0 }))
  return artworks
    .map((artwork) => ({ artwork, score: scoreArtwork(artwork, query) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || b.artwork.id - a.artwork.id)
}

export function sortArtworks(artworks: Artwork[], sort: SortMode): Artwork[] {
  const next = [...artworks]
  switch (sort) {
    case 'oldest':
      return next.sort((a, b) => a.id - b.id)
    case 'popular':
      return next.sort((a, b) => b.popularity - a.popularity || b.id - a.id)
    case 'title':
      return next.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
    case 'latest':
    default:
      return next.sort((a, b) => b.id - a.id)
  }
}

export function filterArtworks(
  artworks: Artwork[],
  filters: GalleryFilters,
  favoriteIds: ReadonlySet<number>,
): Artwork[] {
  let result = artworks

  if (filters.series) result = result.filter((artwork) => artwork.series === filters.series)
  if (filters.author) result = result.filter((artwork) => artwork.author === filters.author)
  if (filters.tag) result = result.filter((artwork) => artwork.tags.includes(filters.tag))
  if (filters.favoritesOnly) result = result.filter((artwork) => favoriteIds.has(artwork.id))

  const query = filters.query.trim()
  if (query) {
    const hits = searchArtworks(result, query)
    if (filters.sort === 'latest') {
      return hits.map((hit) => hit.artwork)
    }
    result = hits.map((hit) => hit.artwork)
  }

  return sortArtworks(result, filters.sort)
}

export function highlightSegments(text: string, query: string): { text: string; match: boolean }[] {
  const tokens = tokenize(query)
  if (tokens.length === 0) return [{ text, match: false }]

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi')
  const parts = text.split(pattern)
  return parts
    .filter((part) => part !== '')
    .map((part) => ({ text: part, match: tokens.includes(normalize(part)) }))
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
