import { describe, expect, it } from 'vitest'

import { dailyArtwork, pickRandomArtwork } from '@/lib/random'

describe('random helpers', () => {
  it('picks an artwork and can exclude one', () => {
    const first = pickRandomArtwork()
    expect(first.id).toBeGreaterThan(0)
    for (let index = 0; index < 20; index += 1) {
      expect(pickRandomArtwork(first.id).id).not.toBe(first.id)
    }
  })

  it('returns a deterministic daily artwork', () => {
    const a = dailyArtwork(new Date('2026-12-08T00:00:00Z'))
    const b = dailyArtwork(new Date('2026-12-08T12:00:00Z'))
    expect(a.id).toBe(b.id)
  })
})
