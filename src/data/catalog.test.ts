import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  artworks,
  artworksByAuthor,
  artworksBySeries,
  authors,
  newestArtworks,
  popularArtworks,
  series,
  stats,
  tagOptions,
} from '@/data/catalog'

const publicDir = resolve(process.cwd(), 'public')

describe('artwork catalogue', () => {
  it('contains the expected collection size', () => {
    expect(artworks).toHaveLength(60)
    expect(stats).toEqual({
      artworks: 60,
      images: 64,
      authors: 35,
      series: 10,
      tags: 175,
      popular: 34,
    })
  })

  it('has unique ids and complete metadata', () => {
    expect(new Set(artworks.map((artwork) => artwork.id)).size).toBe(artworks.length)
    artworks.forEach((artwork) => {
      expect(artwork.title.length).toBeGreaterThan(0)
      expect(artwork.title).not.toContain('undefined')
      expect(artwork.author.length).toBeGreaterThan(0)
      expect(artwork.series.length).toBeGreaterThan(0)
      expect(artwork.images.length).toBe(artwork.imageCount)
      expect(artwork.cover).toEqual(artwork.images[0])
      expect(artwork.tags.every((tag) => tag.length > 0 && tag !== '*')).toBe(true)
    })
  })

  it('has image dimensions and responsive sources in ascending order', () => {
    artworks.forEach((artwork) => {
      artwork.images.forEach((image) => {
        expect(image.width).toBeGreaterThan(0)
        expect(image.height).toBeGreaterThan(0)
        expect(image.sources.length).toBeGreaterThan(0)
        const widths = image.sources.map((source) => source.width)
        expect([...widths].sort((a, b) => a - b)).toEqual(widths)
        expect(image.lqip.startsWith('data:image/webp;base64,')).toBe(true)
        expect(image.color).toMatch(/^#[0-9a-f]{6}$/)
      })
    })
  })

  it('references files that exist in public/', () => {
    artworks.forEach((artwork) => {
      artwork.images.forEach((image) => {
        expect(existsSync(resolve(publicDir, image.original)), image.original).toBe(true)
        image.sources.forEach((source) => {
          expect(existsSync(resolve(publicDir, source.src)), source.src).toBe(true)
        })
      })
      if (artwork.downloadZip) {
        expect(existsSync(resolve(publicDir, artwork.downloadZip)), artwork.downloadZip).toBe(true)
      }
    })
  })

  it('keeps aggregate indexes consistent', () => {
    expect(authors).toHaveLength(35)
    expect(series).toHaveLength(10)
    expect(authors.reduce((total, author) => total + author.count, 0)).toBe(60)
    expect(series.reduce((total, item) => total + item.count, 0)).toBe(60)
    expect(authors[0]?.name).toBe('MiyU')
    expect(newestArtworks[0]?.id).toBe(60)
    expect(popularArtworks[0]?.id).toBe(42)
    expect(tagOptions[0]?.name).toBe('女孩子')
  })

  it('queries works by author and series', () => {
    expect(artworksByAuthor('MiyU')).toHaveLength(19)
    expect(artworksBySeries('Arcaea')).toHaveLength(25)
    expect(artworksByAuthor('Nobody')).toHaveLength(0)
  })
})
