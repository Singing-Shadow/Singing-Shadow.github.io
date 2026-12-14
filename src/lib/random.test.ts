import { describe, expect, it } from 'vitest'

import { artworks } from '@/data/catalog'
import { artworkWeight, dailyArtwork, pickRandomArtwork } from '@/lib/random'

describe('random helpers', () => {
  it('picks an artwork and can exclude one', () => {
    const first = pickRandomArtwork()
    expect(first.id).toBeGreaterThan(0)
    for (let index = 0; index < 20; index += 1) {
      expect(pickRandomArtwork(first.id).id).not.toBe(first.id)
    }
  })

  it('excludes a short history of works', () => {
    const history = [1, 2, 3, 4, 5]
    for (let index = 0; index < 20; index += 1) {
      expect(history).not.toContain(pickRandomArtwork(history).id)
    }
  })

  it('falls back to the full collection when everything is excluded', () => {
    const everyId = artworks.map((artwork) => artwork.id)
    expect(pickRandomArtwork(everyId).id).toBeGreaterThan(0)
  })

  it('biases picks toward works with stronger data signal', () => {
    const low = { id: 1, popularity: 0 } as Parameters<typeof artworkWeight>[0]
    const high = { id: 2, popularity: 100000 } as Parameters<typeof artworkWeight>[0]
    expect(artworkWeight(high)).toBeGreaterThan(artworkWeight(low))
  })

  it('returns a deterministic daily artwork', () => {
    const a = dailyArtwork(new Date('2026-12-08T00:00:00Z'))
    const b = dailyArtwork(new Date('2026-12-08T12:00:00Z'))
    expect(a.id).toBe(b.id)
    expect(a.id).toBeGreaterThan(0)
  })

  it('uses a weighted draw without returning undefined', () => {
    for (let index = 0; index < 50; index += 1) {
      expect(pickRandomArtwork(undefined, () => index / 50).id).toBeGreaterThan(0)
    }
  })
})
