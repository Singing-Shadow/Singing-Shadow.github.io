import { SITE } from '@/data/site'

export function assetUrl(path: string): string {
  if (!path) return ''
  if (
    /^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(path) ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path
  }
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${base}/${path.replace(/^\/+/, '')}`
}

export function absoluteUrl(path: string): string {
  const site = SITE.url.endsWith('/') ? SITE.url : `${SITE.url}/`
  return new URL(assetUrl(path), site).href
}

export function srcset(sources: { src: string; width: number }[]): string {
  return sources.map((source) => `${assetUrl(source.src)} ${source.width}w`).join(', ')
}
