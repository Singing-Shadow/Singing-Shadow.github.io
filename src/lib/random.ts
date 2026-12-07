import { artworks } from '@/data/catalog'
import type { Artwork } from '@/data/types'

export function pickRandomArtwork(excludeId?: number): Artwork {
  const pool =
    excludeId === undefined ? artworks : artworks.filter((artwork) => artwork.id !== excludeId)
  const source = pool.length > 0 ? pool : artworks
  return source[Math.floor(Math.random() * source.length)] as Artwork
}

export function dailyArtwork(date = new Date()): Artwork {
  const key = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  const index = key % artworks.length
  return artworks[index] as Artwork
}
