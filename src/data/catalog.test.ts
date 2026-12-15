import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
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
    expect(artworks).toHaveLength(166)
    expect(stats).toEqual({
      artworks: 166,
      images: 194,
      authors: 116,
      series: 16,
      tags: 569,
      popular: 147,
      withPixiv: 120,
      bookmarks: 1339551,
      likes: 961891,
      views: 10041913,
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

  it('keeps every page of a multi-page work distinct', () => {
    const multi = artworks.filter((artwork) => artwork.images.length > 1)
    expect(multi.length).toBeGreaterThan(0)
    multi.forEach((artwork) => {
      const hashes = artwork.images.map((image) =>
        createHash('sha1')
          .update(readFileSync(resolve(publicDir, image.original)))
          .digest('hex'),
      )
      expect(new Set(hashes).size, `artwork ${artwork.id}`).toBe(hashes.length)
    })
  })

  it('tracks Pixiv provenance for imported works', () => {
    const imported = artworks.filter((artwork) => artwork.pixiv)
    expect(imported.length).toBe(120)
    expect(imported.every((artwork) => (artwork.pixiv?.bookmarks ?? 0) > 0)).toBe(true)
    expect(imported.every((artwork) => artwork.pixiv?.url.includes('/artworks/'))).toBe(true)
    expect(imported.some((artwork) => (artwork.pixiv?.likes ?? 0) > 0)).toBe(true)
    expect(imported.some((artwork) => artwork.pixiv?.rankingSource)).toBe(true)
    expect(authors.filter((author) => author.pixivUrl).length).toBe(95)
    expect(authors.filter((author) => author.bio).length).toBe(91)
    expect(authors.find((author) => author.name === 'MiyU')?.pixivUrl).toContain(
      'pixiv.net/users/25782197',
    )
  })

  it('keeps aggregate indexes consistent', () => {
    expect(authors).toHaveLength(116)
    expect(series).toHaveLength(16)
    expect(authors.reduce((total, author) => total + author.count, 0)).toBe(166)
    expect(series.reduce((total, item) => total + item.count, 0)).toBe(166)
    expect(authors[0]?.name).toBe('MiyU')
    expect(newestArtworks[0]?.id).toBe(205)
    expect(popularArtworks[0]?.id).toBe(42)
    expect(tagOptions[0]?.name).toBe('Arcaea')
  })

  it('queries works by author and series', () => {
    expect(artworksByAuthor('MiyU')).toHaveLength(25)
    expect(artworksBySeries('Arcaea')).toHaveLength(40)
    expect(artworksByAuthor('Nobody')).toHaveLength(0)
  })
})
