export interface ImageSource {
  src: string
  width: number
}

export interface ArtworkImage {
  original: string
  ext: string
  width: number
  height: number
  bytes: number
  color: string
  lqip: string
  src: string
  sources: ImageSource[]
}

export interface PixivSource {
  illustId: string
  url: string
  authorId: string
  authorUrl: string
  bookmarks: number
  views: number
  createDate: string | null
  pageCount: number
}

export interface Artwork {
  id: number
  title: string
  author: string
  series: string
  tags: string[]
  popularity: number
  imageCount: number
  downloadZip: string | null
  cover: ArtworkImage
  images: ArtworkImage[]
  pixiv?: PixivSource
}

export interface AuthorSummary {
  name: string
  count: number
  popularity: number
  latestId: number
  topSeries: string
  pixivUserId?: string
  pixivUrl?: string
}

export interface SeriesSummary {
  name: string
  count: number
  popularity: number
  coverId: number
  topAuthor: string
}

export interface GalleryStats {
  artworks: number
  images: number
  authors: number
  series: number
  tags: number
  popular: number
}

export type SortMode = 'latest' | 'oldest' | 'popular' | 'title'
export type ViewMode = 'grid' | 'list'

export interface GalleryFilters {
  query: string
  series: string
  author: string
  tag: string
  sort: SortMode
  favoritesOnly: boolean
}
