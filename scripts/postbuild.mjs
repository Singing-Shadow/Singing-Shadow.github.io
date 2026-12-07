#!/usr/bin/env node
/**
 * Post-build tasks for the static GitHub Pages deployment.
 *
 * - copy index.html to 404.html so client-side routes survive a hard refresh;
 * - verify every media file referenced by the catalogue exists in dist;
 * - generate sitemap.xml and robots.txt.
 */
import { copyFile, readFile, stat, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const dataDir = path.join(root, 'src', 'data')
const siteUrl = (process.env.SITE_URL ?? 'https://singing-shadow.github.io').replace(/\/$/, '')

async function readJson(name) {
  return JSON.parse(await readFile(path.join(dataDir, name), 'utf8'))
}

async function ensureFile(relative, label) {
  const target = path.join(dist, relative)
  if (!existsSync(target)) {
    throw new Error(`${label} is missing from dist: ${relative}`)
  }
  return stat(target)
}

function xmlEscape(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

async function main() {
  await ensureFile('index.html', 'build entry')
  await ensureFile('og/og-cover.jpg', 'social preview')

  const [artworks, authors, series] = await Promise.all([
    readJson('artworks.json'),
    readJson('authors.json'),
    readJson('series.json'),
  ])

  let mediaFiles = 0
  let mediaBytes = 0
  for (const artwork of artworks) {
    for (const image of artwork.images) {
      for (const source of image.sources) {
        const info = await ensureFile(source.src, `artwork ${artwork.id}`)
        mediaFiles += 1
        mediaBytes += info.size
      }
      const original = await ensureFile(image.original, `artwork ${artwork.id}`)
      mediaBytes += original.size
    }
    if (artwork.downloadZip) {
      await ensureFile(artwork.downloadZip, `artwork ${artwork.id} zip`)
    }
  }

  await copyFile(path.join(dist, 'index.html'), path.join(dist, '404.html'))

  const today = new Date().toISOString().slice(0, 10)
  const urls = [
    { loc: `${siteUrl}/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${siteUrl}/gallery`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${siteUrl}/ranking`, priority: '0.7', changefreq: 'weekly' },
    { loc: `${siteUrl}/about`, priority: '0.5', changefreq: 'monthly' },
    ...artworks.map((artwork) => ({
      loc: `${siteUrl}/works/${artwork.id}`,
      priority: '0.7',
      changefreq: 'monthly',
    })),
    ...authors.map((author) => ({
      loc: `${siteUrl}/authors/${encodeURIComponent(author.name)}`,
      priority: '0.5',
      changefreq: 'monthly',
    })),
    ...series.map((item) => ({
      loc: `${siteUrl}/series/${encodeURIComponent(item.name)}`,
      priority: '0.5',
      changefreq: 'monthly',
    })),
  ]

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (entry) => `  <url>
    <loc>${xmlEscape(entry.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`
  await writeFile(path.join(dist, 'sitemap.xml'), sitemap, 'utf8')

  const robots = `User-agent: *
Allow: /
Disallow: /favorites

Sitemap: ${siteUrl}/sitemap.xml
`
  await writeFile(path.join(dist, 'robots.txt'), robots, 'utf8')

  const mb = (mediaBytes / 1024 / 1024).toFixed(1)
  console.log(
    `[postbuild] 404 fallback, sitemap (${urls.length} urls), robots.txt, ${mediaFiles} responsive files (${mb} MB) verified.`,
  )
}

main().catch((error) => {
  console.error('[postbuild]', error)
  process.exitCode = 1
})
