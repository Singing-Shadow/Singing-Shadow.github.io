import { describe, expect, it } from 'vitest'

import { absoluteUrl, assetUrl, srcset } from '@/lib/asset'

describe('asset URL helpers', () => {
  it('prefixes local media paths with the base URL', () => {
    expect(assetUrl('media/1/1.jpg')).toBe('/media/1/1.jpg')
    expect(assetUrl('/media/1/1.jpg')).toBe('/media/1/1.jpg')
  })

  it('leaves absolute, data and blob URLs untouched', () => {
    expect(assetUrl('https://example.com/a.jpg')).toBe('https://example.com/a.jpg')
    expect(assetUrl('data:image/webp;base64,abc')).toBe('data:image/webp;base64,abc')
    expect(assetUrl('blob:test')).toBe('blob:test')
    expect(assetUrl('')).toBe('')
  })

  it('builds srcsets and absolute URLs', () => {
    expect(srcset([{ src: 'media/a-480.webp', width: 480 }])).toBe('/media/a-480.webp 480w')
    expect(absoluteUrl('media/a.webp')).toBe('https://singing-shadow.github.io/media/a.webp')
  })
})
