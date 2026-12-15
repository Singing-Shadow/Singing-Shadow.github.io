#!/usr/bin/env node
/**
 * Post-build tasks for the static GitHub Pages deployment.
 *
 * Pising is a private, link-shared gallery: we explicitly ask search engines
 * not to index, follow, archive, snippet or cache images.
 *
 * - copy index.html to 404.html so client-side routes survive a hard refresh;
 * - verify every media file referenced by the catalogue exists in dist;
 * - generate a robots.txt that disallows crawling and omits any sitemap.
 */
import { copyFile, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const dataDir = path.join(root, 'src', 'data')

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

async function main() {
  await ensureFile('index.html', 'build entry')
  await ensureFile('og/og-cover.jpg', 'social preview')

  const artworks = await readJson('artworks.json')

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

  // A private gallery should not advertise its routes to crawlers. Keeping a
  // stale sitemap from an earlier build would defeat that, so remove it.
  await rm(path.join(dist, 'sitemap.xml'), { force: true })
  await writeFile(path.join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n', 'utf8')

  const mb = (mediaBytes / 1024 / 1024).toFixed(1)
  console.log(
    `[postbuild] 404 fallback, robots.txt (noindex), ${mediaFiles} responsive files (${mb} MB) verified.`,
  )
}

main().catch((error) => {
  console.error('[postbuild]', error)
  process.exitCode = 1
})
