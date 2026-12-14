import { artworks } from '@/data/catalog'
import type { Artwork } from '@/data/types'

/** Quality signal used to bias random picks toward better-loved works. */
export function artworkWeight(artwork: Artwork): number {
  const pixiv = artwork.pixiv
  const signal = Math.max(
    pixiv?.bookmarks ?? 0,
    pixiv?.likes ? pixiv.likes * 2 : 0,
    artwork.popularity,
    1,
  )
  return 1 + Math.log10(1 + signal)
}

function weightedPick(pool: Artwork[], random: () => number): Artwork {
  const total = pool.reduce((sum, artwork) => sum + artworkWeight(artwork), 0)
  let cursor = random() * total
  for (const artwork of pool) {
    cursor -= artworkWeight(artwork)
    if (cursor <= 0) return artwork
  }
  return pool[pool.length - 1] as Artwork
}

/**
 * Pick a random artwork, optionally excluding the current one (or a short
 * history) so "换一张" never shows the same image twice in a row.
 */
export function pickRandomArtwork(
  exclude?: number | number[],
  random: () => number = Math.random,
): Artwork {
  const excluded = new Set<number>(
    exclude === undefined ? [] : Array.isArray(exclude) ? exclude : [exclude],
  )
  const filtered =
    excluded.size > 0 ? artworks.filter((artwork) => !excluded.has(artwork.id)) : artworks
  const pool = filtered.length > 0 ? filtered : artworks
  return weightedPick(pool, random)
}

function mulberry32(seed: number): () => number {
  let value = seed >>> 0
  return () => {
    value += 0x6d2b79f5
    let next = value
    next = Math.imul(next ^ (next >>> 15), next | 1)
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61)
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

/** Stable daily pick: same work for the same local calendar day. */
export function dailyArtwork(date = new Date()): Artwork {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  let hash = 2166136261
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return weightedPick(artworks, mulberry32(hash))
}
