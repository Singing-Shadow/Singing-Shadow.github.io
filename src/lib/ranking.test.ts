import { describe, expect, it } from 'vitest'

import { artworkRankings, bookmarkArtworks, overallArtworks, popularArtworks } from '@/data/catalog'
import { artworks } from '@/data/catalog'
import { getArtwork } from '@/data/catalog'
import {
  METRIC_META,
  metricValue,
  overallScore,
  rankArtworks,
  type ArtworkMetric,
} from '@/lib/ranking'

describe('ranking helpers', () => {
  it('only includes works with actual data on the Pixiv boards', () => {
    expect(bookmarkArtworks.every((artwork) => (artwork.pixiv?.bookmarks ?? 0) > 0)).toBe(true)
    expect(bookmarkArtworks[0]?.pixiv?.bookmarks).toBeGreaterThanOrEqual(
      bookmarkArtworks[1]?.pixiv?.bookmarks ?? 0,
    )
    expect(artworkRankings.likes.every((artwork) => (artwork.pixiv?.likes ?? 0) > 0)).toBe(true)
    expect(artworkRankings.views.every((artwork) => (artwork.pixiv?.views ?? 0) > 0)).toBe(true)
  })

  it('keeps legacy works on the overall board via the fallback score', () => {
    const legacy = popularArtworks.find((artwork) => !artwork.pixiv?.bookmarks)
    expect(legacy).toBeDefined()
    expect(overallScore(legacy!)).toBeGreaterThan(0)
    expect(overallArtworks.length).toBeGreaterThan(bookmarkArtworks.length)
  })

  it('computes weighted overall scores for actual Pixiv data', () => {
    const work = getArtwork(164)!
    const expected = Math.round(
      (work.pixiv?.bookmarks ?? 0) +
        (work.pixiv?.likes ?? 0) * 1.5 +
        (work.pixiv?.views ?? 0) * 0.02,
    )
    expect(overallScore(work)).toBe(expected)
    expect(metricValue(work, 'bookmarks')).toBe(work.pixiv?.bookmarks)
    expect(metricValue(work, 'likes')).toBe(work.pixiv?.likes)
    expect(metricValue(work, 'views')).toBe(work.pixiv?.views)
    expect(metricValue(work, 'overall')).toBe(expected)
  })

  it('sorts every metric descending and supports ranking any subset', () => {
    const metrics: ArtworkMetric[] = ['bookmarks', 'likes', 'views', 'overall']
    for (const metric of metrics) {
      const ranked = rankArtworks(artworks, metric)
      expect(ranked.length).toBeGreaterThan(0)
      for (let index = 1; index < Math.min(ranked.length, 30); index += 1) {
        expect(metricValue(ranked[index - 1]!, metric)).toBeGreaterThanOrEqual(
          metricValue(ranked[index]!, metric),
        )
      }
      expect(METRIC_META[metric].label.length).toBeGreaterThan(0)
    }
  })
})
