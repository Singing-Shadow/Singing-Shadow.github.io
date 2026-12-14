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
  arcaeaVimm: 'https://wiki.arcaea.cn/index.php?title=VIIM',
  startedYear: 2024,
  version: '1.2.0',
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
  初音ミク: {
    description: '葱色双马尾，和永远唱不完的歌。',
    tone: '#39c5bb',
  },
  'Blue Archive': {
    description: '基沃托斯的日常，枪械与午后阳光并存。',
    tone: '#4a90e2',
  },
  原神: {
    description: '提瓦特的旅途，在元素与风之间停驻。',
    tone: '#d4a24c',
  },
  'Fate/Grand Order': {
    description: '英灵、圣杯，与人理烧却前的片刻。',
    tone: '#b08b3e',
  },
  明日方舟: {
    description: '泰拉大陆的阴云与矿石病，冷峻而克制。',
    tone: '#5c6670',
  },
  其他: {
    description: '还没归入固定分类的相遇。',
    tone: '#7b8794',
  },
}

export const SERIES_FALLBACK: SeriesMeta = {
  description: '尚未归类的收藏。',
  tone: '#0096fa',
}

export function seriesMeta(name: string): SeriesMeta {
  return SERIES_META[name] ?? SERIES_FALLBACK
}
