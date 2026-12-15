import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import { usePageMeta } from '@/composables/usePageMeta'

function mountMeta(options: Parameters<typeof usePageMeta>[0]) {
  return mount(
    defineComponent({
      setup() {
        usePageMeta(options)
        return () => h('div')
      },
    }),
  )
}

describe('usePageMeta', () => {
  it('sets titles, descriptions and canonical links', () => {
    mountMeta({
      title: '画廊',
      description: '全部作品',
      path: '/gallery',
    })
    expect(document.title).toBe('画廊 · Pising')
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      '全部作品',
    )
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://singing-shadow.github.io/gallery',
    )
    expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
      '画廊 · Pising',
    )
  })

  it('supports full titles and article metadata', () => {
    mountMeta({
      title: 'Pising · 私选插画收藏馆',
      fullTitle: true,
      type: 'article',
      image: '/media/1/1-960.webp',
      path: '/works/1',
    })
    expect(document.title).toBe('Pising · 私选插画收藏馆')
    expect(document.head.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe(
      'article',
    )
    expect(document.head.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
      'https://singing-shadow.github.io/media/1/1-960.webp',
    )
  })

  it('always opts every route out of indexing for the private gallery', () => {
    mountMeta({ title: '收藏', path: '/favorites' })
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow, noarchive, nosnippet, noimageindex',
    )
    expect(document.head.querySelector('meta[name="googlebot"]')?.getAttribute('content')).toBe(
      'noindex, nofollow, noarchive, nosnippet, noimageindex',
    )
  })

  it('accepts absolute image URLs', () => {
    mountMeta({ title: 'X', image: 'https://cdn.example.com/a.jpg' })
    expect(document.head.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
      'https://cdn.example.com/a.jpg',
    )
  })
})
