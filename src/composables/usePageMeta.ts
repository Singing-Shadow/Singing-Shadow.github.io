import { watchEffect } from 'vue'

import { SITE } from '@/data/site'
import { absoluteUrl } from '@/lib/asset'

export interface PageMetaOptions {
  title: string
  description?: string
  image?: string
  type?: 'website' | 'article'
  path?: string
  fullTitle?: boolean
}

function upsertMeta(key: string, content: string, attribute: 'name' | 'property' = 'name'): void {
  if (!content) return
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function upsertLink(rel: string, href: string): void {
  let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!element) {
    element = document.createElement('link')
    element.rel = rel
    document.head.appendChild(element)
  }
  element.href = href
}

export function usePageMeta(options: PageMetaOptions | (() => PageMetaOptions)): void {
  watchEffect(() => {
    const value = typeof options === 'function' ? options() : options
    const title = value.fullTitle ? value.title : `${value.title} · ${SITE.name}`
    const description = value.description ?? SITE.description
    const path = value.path ?? window.location.pathname
    const canonical = /^https?:/i.test(path) ? path : new URL(path, SITE.url).href
    const image = value.image
      ? /^https?:/i.test(value.image)
        ? value.image
        : absoluteUrl(value.image)
      : absoluteUrl('og/og-cover.jpg')

    document.title = title
    upsertMeta('description', description)
    upsertMeta('og:title', title, 'property')
    upsertMeta('og:description', description, 'property')
    upsertMeta('og:url', canonical, 'property')
    upsertMeta('og:image', image, 'property')
    upsertMeta('og:type', value.type ?? 'website', 'property')
    upsertMeta('twitter:card', 'summary_large_image')
    upsertMeta('twitter:title', title)
    upsertMeta('twitter:description', description)
    upsertMeta('twitter:image', image)
    upsertLink('canonical', canonical)
    // Private link-shared gallery: every route opts out of indexing.
    upsertMeta('robots', 'noindex, nofollow, noarchive, nosnippet, noimageindex')
    upsertMeta('googlebot', 'noindex, nofollow, noarchive, nosnippet, noimageindex')
  })
}
