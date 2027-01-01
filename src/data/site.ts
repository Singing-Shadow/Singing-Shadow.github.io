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
  version: '1.3.0',
  downloadPasscode: import.meta.env.VITE_DOWNLOAD_PASSCODE ?? '616',
  heroId: 164,
  featuredIds: [164, 204, 203],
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
      id: 164,
      kicker: 'Editor’s pick',
      note: '星光落在弦与羽翼之间，像一段还没结束的旅程。',
    },
    {
      id: 204,
      kicker: 'Spotlight',
      note: '放课后的一小段秘密，被画成了很轻的夏天。',
    },
    {
      id: 203,
      kicker: 'Miku',
      note: '电子色的初音，把十年后的歌仍唱得很亮。',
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
  绝区零: {
    description: '新艾利都的霓虹与空洞，在都市传说里闪烁。',
    tone: '#e8674c',
  },
  鸣潮: {
    description: '声骸与潮汐之间，旅人继续向前。',
    tone: '#5b93d6',
  },
  '胜利女神：NIKKE': {
    description: '把后背交给彼此，在地面之上夺回明天。',
    tone: '#e45d7c',
  },
  '明日方舟：终末地': {
    description: '塔卫二的荒原上，新的开拓刚刚开始。',
    tone: '#778594',
  },
  碧蓝航线: {
    description: '舰装与海风，在港区的午后相遇。',
    tone: '#3b9ad9',
  },
  尘白禁区: {
    description: '雪境之中，少女们守住最后的日常。',
    tone: '#6aa9d8',
  },
  赛马娘: {
    description: '奔跑的少女，与赛场上一瞬的光。',
    tone: '#ef8a5a',
  },
  VTuber: {
    description: '屏幕那端的她们，也有自己的星空。',
    tone: '#8b7cf6',
  },
  鬼灭之刃: {
    description: '刀光与呼吸，在夜色里斩开一线。',
    tone: '#3e8e7e',
  },
  偶像大师: {
    description: '舞台灯亮起，梦想一场接一场。',
    tone: '#e86a9a',
  },
  'Stella Sora': {
    description: '星与天空之间，少女们的旅途刚刚开始。',
    tone: '#5b9fd8',
  },
  '超かぐや姫！': {
    description: '月与花，在歌声里照亮夜空。',
    tone: '#e779a8',
  },
  '哈利·波特': {
    description: '魔法、飞天扫帚与一点不合时宜的心动。',
    tone: '#a9853c',
  },
  物语系列: {
    description: '怪异的夏夜，和说不完的少女心事。',
    tone: '#9b7dd6',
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
