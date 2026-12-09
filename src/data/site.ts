import statsData from '@/data/stats.json'
import type { GalleryStats } from '@/data/types'

export interface SeriesMeta {
  description: string
  tone: string
}

const siteStats = statsData as GalleryStats

export const SITE = {
  name: 'Pising',
  chineseName: '私选插画收藏馆',
  tagline: '把喜欢的画，收进一座小小的美术馆。',
  description: `Pising 是一座私人的插画收藏馆，收录 ${siteStats.artworks} 幅来自 Pixiv 的插画，按系列、作者与标签浏览。`,
  author: 'Singing-Shadow',
  url: import.meta.env.VITE_SITE_URL ?? 'https://singing-shadow.github.io',
  github: 'https://github.com/Singing-Shadow/Singing-Shadow.github.io',
  pixiv: 'https://www.pixiv.net',
  arcaeaWiki: 'https://wiki.arcaea.cn/',
  startedYear: 2024,
  version: '1.1.0',
  downloadPasscode: import.meta.env.VITE_DOWNLOAD_PASSCODE ?? '616',
  heroId: 1,
  featuredIds: [16, 42, 21],
  friendLinks: [
    {
      label: '题库答题系统',
      href: 'http://159.75.85.244/',
      note: 'Vue 3 + Fastify · Basic Auth（用户名 admin）',
    },
    { label: 'Dylan Yu', href: 'https://dylanyu233.rbind.io', note: '设计 / 前端' },
    { label: 'MrRightXingYue', href: 'https://github.com/MrRightXingYue', note: 'GitHub' },
    { label: 'Arcaea Wiki', href: 'https://wiki.arcaea.cn/', note: 'Arcaea 资料站' },
    { label: 'Pixiv', href: 'https://www.pixiv.net', note: '作品来源' },
  ],
  spotlights: [
    {
      id: 16,
      kicker: 'Editor’s pick',
      note: '展览级别的凝视。米山舞笔下的角色，总像在看向画面之外。',
    },
    {
      id: 42,
      kicker: 'Scenery',
      note: '白夜 ReKi 的风景有一种安静的引力，让人想走进去。',
    },
    {
      id: 21,
      kicker: 'Spotlight',
      note: '一句「愛してる」，被画成了可以长久凝视的瞬间。',
    },
  ],
} as const

export const SERIES_META: Record<string, SeriesMeta> = {
  Arcaea: {
    description: '光与对立，在玻璃般的世界里交错。',
    tone: '#5b8def',
  },
  原创: {
    description: '不属于任何故事的她们，反而拥有最多的可能。',
    tone: '#e34f6f',
  },
  Pokemon: {
    description: '神兽、训练家，与旅途里忽然安静下来的风景。',
    tone: '#d99a24',
  },
  Charlotte: {
    description: '一瞬的能力，和无法重来的夏天。',
    tone: '#2fa59b',
  },
  东方Project: {
    description: '幻想乡的巫女，与永远过不完的日常。',
    tone: '#c4473a',
  },
  'らき☆すた': {
    description: '放学后的闲聊，永远不嫌多。',
    tone: '#ef8a2e',
  },
  四月は君の嘘: {
    description: '春天、提琴，与来不及说完的话。',
    tone: '#6b8fce',
  },
  '崩坏：星穹铁道': {
    description: '银河列车驶过之后，留下的一帧。',
    tone: '#7c6bd6',
  },
  推しの子: {
    description: '谎言与爱，在舞台上同时发光。',
    tone: '#e2579b',
  },
  轻音少女: {
    description: '茶杯、吉他，和一个慵懒的下午。',
    tone: '#7ba65d',
  },
}

export const SERIES_FALLBACK: SeriesMeta = {
  description: '尚未归类的收藏。',
  tone: '#0096fa',
}

export function seriesMeta(name: string): SeriesMeta {
  return SERIES_META[name] ?? SERIES_FALLBACK
}
