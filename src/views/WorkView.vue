<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Copy,
  Download,
  Flame,
  Maximize2,
  Share2,
} from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import ArtworkGrid from '@/components/ArtworkGrid.vue'
import ArtworkImage from '@/components/ArtworkImage.vue'
import DownloadDialog from '@/components/DownloadDialog.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import LightboxViewer from '@/components/LightboxViewer.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import { useFavorites } from '@/composables/useFavorites'
import { usePageMeta } from '@/composables/usePageMeta'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { hasOpenModalOverlay, isEditableTarget } from '@/composables/useShortcuts'
import { useSwipe } from '@/composables/useSwipe'
import { pushToast } from '@/composables/useToast'
import { artworks, getArtwork } from '@/data/catalog'
import { seriesMeta } from '@/data/site'
import { assetUrl } from '@/lib/asset'
import {
  formatBytes,
  formatDate,
  formatPopularity,
  formatResolution,
  initialOf,
} from '@/lib/format'
import { copyText, shareUrl } from '@/lib/share'

const route = useRoute()
const router = useRouter()
const favorites = useFavorites()
const shortcutHelp = useShortcutHelp()

const artwork = computed(() => getArtwork(route.params.id as string))

usePageMeta(() => {
  if (!artwork.value) return { title: '作品不存在', path: route.fullPath }
  const work = artwork.value
  return {
    title: `${work.title} — ${work.author}`,
    description: `《${work.title}》，作者 ${work.author}，收录于 Pising 的 ${work.series} 系列。${work.tags
      .slice(0, 4)
      .map((tag) => `#${tag}`)
      .join(' ')}`,
    image: assetUrl(work.cover.src),
    type: 'article' as const,
    path: `/works/${work.id}`,
  }
})

const imageIndex = ref(0)
const lightboxOpen = ref(false)
const downloadOpen = ref(false)

const currentImage = computed(
  () => artwork.value?.images[imageIndex.value] ?? artwork.value?.images[0],
)
const tone = computed(() => seriesMeta(artwork.value?.series ?? '').tone)
const authorTo = computed(() => ({ name: 'author', params: { name: artwork.value?.author ?? '' } }))
const seriesTo = computed(() => ({ name: 'series', params: { name: artwork.value?.series ?? '' } }))

const ordered = [...artworks].sort((a, b) => a.id - b.id)
const position = computed(() => ordered.findIndex((item) => item.id === artwork.value?.id))
const previous = computed(() => (position.value > 0 ? ordered[position.value - 1] : undefined))
const next = computed(() =>
  position.value >= 0 && position.value < ordered.length - 1
    ? ordered[position.value + 1]
    : undefined,
)

const related = computed(() => {
  const work = artwork.value
  if (!work) return []
  const sameSeries = artworks
    .filter((item) => item.id !== work.id && item.series === work.series)
    .sort((a, b) => b.popularity - a.popularity || b.id - a.id)
  const sameAuthor = artworks
    .filter((item) => item.id !== work.id && item.author === work.author)
    .sort((a, b) => b.popularity - a.popularity || b.id - a.id)
  const seen = new Set<number>()
  return [...sameSeries, ...sameAuthor]
    .filter((item) => {
      if (seen.has(item.id)) return false
      seen.add(item.id)
      return true
    })
    .slice(0, 4)
})

watch(
  () => artwork.value?.id,
  () => {
    imageIndex.value = 0
    lightboxOpen.value = false
    downloadOpen.value = false
  },
)

function stepImage(delta: number): void {
  const total = artwork.value?.images.length ?? 0
  if (total < 2) return
  imageIndex.value = (imageIndex.value + delta + total) % total
}

/** Route changes are async: never stack a second push while one is in flight. */
let navigating = false
async function goToWork(target: { id: number } | undefined): Promise<void> {
  if (!target || navigating) return
  navigating = true
  try {
    await router.push({ name: 'work', params: { id: target.id } })
  } finally {
    navigating = false
  }
}

function toggleFavorite(): void {
  const work = artwork.value
  if (!work) return
  // Same state and copy as FavoriteButton so the button, the shortcut and the
  // toast can never disagree.
  const added = favorites.toggle(work.id)
  pushToast(added ? `已收藏《${work.title}》` : `已取消收藏《${work.title}》`, {
    tone: added ? 'rose' : 'default',
  })
}

/**
 * A horizontal swipe walks through the artwork's images; at either edge (or
 * for a single-image work) it moves to the adjacent work instead.
 */
function swipeWork(delta: 1 | -1): void {
  const work = artwork.value
  if (!work) return
  const total = work.images.length
  if (total > 1) {
    const targetIndex = imageIndex.value + delta
    if (targetIndex >= 0 && targetIndex < total) {
      imageIndex.value = targetIndex
      return
    }
  }
  void goToWork(delta > 0 ? next.value : previous.value)
}

let lastSwipeAt = -Infinity
const swipe = useSwipe({
  threshold: 60,
  onSwipe: (direction) => {
    lastSwipeAt = Date.now()
    swipeWork(direction === 'left' ? 1 : -1)
  },
})

/** Suppress the synthetic click browsers emit after a touch swipe. */
function openLightbox(): void {
  if (Date.now() - lastSwipeAt < 450) return
  lightboxOpen.value = true
}

function onKeydown(event: KeyboardEvent): void {
  if (!artwork.value || lightboxOpen.value || downloadOpen.value) return
  if (shortcutHelp.isOpen.value || hasOpenModalOverlay()) return
  if (event.defaultPrevented || event.isComposing || event.repeat) return
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (isEditableTarget(event.target)) return

  const key = event.key
  if (key === 'j') {
    event.preventDefault()
    void goToWork(next.value)
    return
  }
  if (key === 'k') {
    event.preventDefault()
    void goToWork(previous.value)
    return
  }
  if (key === 'f') {
    event.preventDefault()
    toggleFavorite()
    return
  }
  if (key === 'l') {
    event.preventDefault()
    lightboxOpen.value = true
    return
  }
  if (key === 'd') {
    event.preventDefault()
    downloadOpen.value = true
    return
  }
  if (key === '[' || key === ']') {
    event.preventDefault()
    stepImage(key === '[' ? -1 : 1)
    return
  }
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return
  event.preventDefault()
  if ((artwork.value.images.length ?? 0) > 1) {
    stepImage(key === 'ArrowLeft' ? -1 : 1)
    return
  }
  void goToWork(key === 'ArrowLeft' ? previous.value : next.value)
}

async function copyLink(): Promise<void> {
  const copied = await copyText(window.location.href)
  pushToast(copied ? '作品链接已复制' : '复制失败，请手动复制地址栏链接', {
    tone: copied ? 'success' : 'default',
  })
}

async function share(): Promise<void> {
  if (!artwork.value) return
  const shared = await shareUrl(
    window.location.href,
    `《${artwork.value.title}》— ${artwork.value.author}`,
  )
  if (!shared) {
    pushToast('分享已取消', { tone: 'default' })
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div v-if="artwork" class="work-page">
    <div class="container-wide">
      <nav class="breadcrumb" aria-label="面包屑">
        <RouterLink to="/">首页</RouterLink>
        <ChevronRight :size="13" aria-hidden="true" />
        <RouterLink to="/gallery">画廊</RouterLink>
        <ChevronRight :size="13" aria-hidden="true" />
        <RouterLink :to="seriesTo">{{ artwork.series }}</RouterLink>
        <ChevronRight :size="13" aria-hidden="true" />
        <span aria-current="page">{{ artwork.title }}</span>
      </nav>

      <div class="work-layout">
        <section class="work-stage" aria-label="作品图像">
          <div class="work-stage__top">
            <span class="work-stage__count">
              {{ imageIndex + 1 }} / {{ artwork.images.length }}
              <span v-if="artwork.imageCount > 1">· 多图作品</span>
            </span>
            <div class="work-stage__top-actions">
              <FavoriteButton :artwork-id="artwork.id" :title="artwork.title" small />
            </div>
          </div>

          <button
            type="button"
            class="work-stage__main"
            :aria-label="`打开《${artwork.title}》大图`"
            @pointerdown="swipe.onPointerDown"
            @pointermove="swipe.onPointerMove"
            @pointerup="swipe.onPointerUp"
            @pointercancel="swipe.onPointerCancel"
            @click="openLightbox"
          >
            <ArtworkImage
              v-if="currentImage"
              :key="`${currentImage.original}-${imageIndex}`"
              :image="currentImage"
              :alt="`${artwork.title} — 第 ${imageIndex + 1} 张`"
              sizes="(max-width: 900px) 92vw, 68vw"
              fit="contain"
              eager
            />
            <span class="work-stage__zoom" aria-hidden="true">
              <Maximize2 :size="17" />
              查看大图
            </span>
          </button>

          <div
            v-if="artwork.images.length > 1"
            class="work-stage__thumbs"
            role="group"
            aria-label="切换作品图像"
          >
            <button
              v-for="(image, index) in artwork.images"
              :key="image.original"
              type="button"
              class="work-stage__thumb"
              :class="{ 'is-active': index === imageIndex }"
              :aria-label="`查看第 ${index + 1} 张`"
              :aria-pressed="index === imageIndex"
              @click="imageIndex = index"
            >
              <ArtworkImage
                :image="image"
                :alt="`${artwork.title} 缩略图 ${index + 1}`"
                sizes="120px"
              />
            </button>
          </div>

          <p class="work-stage__hint">
            <span>点击图像查看大图</span>
            <span v-if="artwork.images.length > 1" class="work-stage__hint-keys">
              ← → / [ ] 切换图片
            </span>
            <span v-else class="work-stage__hint-keys">← → 切换作品</span>
            <span class="work-stage__hint-more">J / K 切换作品 · F 收藏 · L 大图</span>
            <span class="work-stage__hint-touch">
              左右滑动切换{{ artwork.images.length > 1 ? '图片' : '作品' }}
            </span>
          </p>
        </section>

        <aside class="work-info">
          <RouterLink :to="seriesTo" class="work-info__series">
            <span class="work-info__dot" :style="{ background: tone }" aria-hidden="true"></span>
            {{ artwork.series }}
          </RouterLink>

          <h1 class="work-info__title">{{ artwork.title }}</h1>

          <RouterLink :to="authorTo" class="author-chip">
            <span class="author-chip__avatar" aria-hidden="true">{{
              initialOf(artwork.author)
            }}</span>
            <span class="author-chip__text">
              <span class="author-chip__name">{{ artwork.author }}</span>
              <span class="author-chip__label">查看作者全部作品</span>
            </span>
            <ArrowRight :size="15" aria-hidden="true" />
          </RouterLink>

          <div class="work-info__actions">
            <FavoriteButton :artwork-id="artwork.id" :title="artwork.title" label />
            <button type="button" class="btn btn--primary" @click="downloadOpen = true">
              <Download :size="16" aria-hidden="true" />
              下载
            </button>
            <button
              type="button"
              class="btn btn--ghost btn--sm work-info__icon-btn"
              aria-label="复制链接"
              title="复制链接"
              @click="copyLink"
            >
              <Copy :size="15" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="btn btn--ghost btn--sm work-info__icon-btn"
              aria-label="分享作品"
              title="分享作品"
              @click="share"
            >
              <Share2 :size="15" aria-hidden="true" />
            </button>
          </div>

          <dl class="work-meta">
            <div>
              <dt>收录编号</dt>
              <dd>#{{ String(artwork.id).padStart(3, '0') }}</dd>
            </div>
            <div>
              <dt>图像数量</dt>
              <dd>{{ artwork.imageCount }} 张</dd>
            </div>
            <div>
              <dt>分辨率</dt>
              <dd>{{ formatResolution(artwork.cover.width, artwork.cover.height) }}</dd>
            </div>
            <div>
              <dt>原图体积</dt>
              <dd>
                {{ formatBytes(artwork.images.reduce((sum, image) => sum + image.bytes, 0)) }}
              </dd>
            </div>
            <div
              v-if="
                artwork.popularity > 0 &&
                (!artwork.pixiv || artwork.pixiv.bookmarks !== artwork.popularity)
              "
            >
              <dt>收藏热度</dt>
              <dd class="work-meta__pop">
                <Flame :size="13" aria-hidden="true" />
                {{ formatPopularity(artwork.popularity) }}
              </dd>
            </div>
            <div v-if="artwork.pixiv">
              <dt>Pixiv 来源</dt>
              <dd>
                <a
                  :href="artwork.pixiv.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="work-meta__link"
                >
                  #{{ artwork.pixiv.illustId }}
                </a>
              </dd>
            </div>
            <div v-if="artwork.pixiv && artwork.pixiv.bookmarks > 0">
              <dt>Pixiv 书签</dt>
              <dd>{{ formatPopularity(artwork.pixiv.bookmarks) }}</dd>
            </div>
            <div v-if="artwork.pixiv && (artwork.pixiv.likes ?? 0) > 0">
              <dt>Pixiv 点赞</dt>
              <dd>{{ formatPopularity(artwork.pixiv.likes ?? 0) }}</dd>
            </div>
            <div v-if="artwork.pixiv && artwork.pixiv.views > 0">
              <dt>Pixiv 浏览</dt>
              <dd>{{ formatPopularity(artwork.pixiv.views) }}</dd>
            </div>
            <div v-if="artwork.pixiv?.createDate">
              <dt>Pixiv 发布</dt>
              <dd>{{ formatDate(artwork.pixiv!.createDate ?? '') }}</dd>
            </div>
            <div v-if="artwork.pixiv?.syncedAt">
              <dt>数据更新</dt>
              <dd>{{ artwork.pixiv!.syncedAt }}</dd>
            </div>
            <div v-if="artwork.pixiv?.rankingSource">
              <dt>来源记录</dt>
              <dd>{{ artwork.pixiv.rankingSource }}</dd>
            </div>
          </dl>

          <div class="work-tags">
            <span class="work-tags__label">标签</span>
            <div class="work-tags__list">
              <RouterLink
                v-for="tag in artwork.tags"
                :key="tag"
                :to="{ name: 'gallery', query: { tag } }"
                class="tag"
              >
                #{{ tag }}
              </RouterLink>
            </div>
          </div>

          <p class="work-info__note">
            作品版权归原作者 {{ artwork.author }} 所有。本站仅作个人收藏与展示，不提供商业授权。
          </p>
        </aside>
      </div>

      <section v-if="related.length > 0" class="related">
        <SectionHeading
          eyebrow="More like this"
          title="你也许还会喜欢"
          :description="`同属 ${artwork.series} 系列，或来自同一位作者。`"
          link-to="/gallery"
          link-label="继续浏览"
        />
        <ArtworkGrid :works="related" />
      </section>

      <nav class="work-nav" aria-label="上一幅与下一幅">
        <RouterLink
          v-if="previous"
          :to="{ name: 'work', params: { id: previous.id } }"
          class="work-nav__item work-nav__item--prev"
        >
          <ArrowLeft :size="16" aria-hidden="true" />
          <span class="work-nav__thumb">
            <ArtworkImage :image="previous.cover" :alt="previous.title" sizes="64px" />
          </span>
          <span class="work-nav__text">
            <span>上一幅</span>
            <strong>{{ previous.title }}</strong>
          </span>
        </RouterLink>
        <span v-else class="work-nav__spacer"></span>

        <RouterLink
          v-if="next"
          :to="{ name: 'work', params: { id: next.id } }"
          class="work-nav__item work-nav__item--next"
        >
          <span class="work-nav__text">
            <span>下一幅</span>
            <strong>{{ next.title }}</strong>
          </span>
          <span class="work-nav__thumb">
            <ArtworkImage :image="next.cover" :alt="next.title" sizes="64px" />
          </span>
          <ArrowRight :size="16" aria-hidden="true" />
        </RouterLink>
      </nav>
    </div>

    <LightboxViewer
      :open="lightboxOpen"
      :images="artwork.images"
      :index="imageIndex"
      :title="artwork.title"
      @close="lightboxOpen = false"
      @update:index="imageIndex = $event"
    />
    <DownloadDialog v-model:open="downloadOpen" :artwork="artwork" />
  </div>

  <NotFoundView v-else />
</template>

<style scoped>
.work-page {
  padding-top: 18px;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 0 24px;
  overflow: hidden;
  font-size: 0.72rem;
  color: var(--faint);
  white-space: nowrap;
}

.breadcrumb a {
  overflow: hidden;
  max-width: 180px;
  text-overflow: ellipsis;
  transition: color 0.2s var(--ease);
}

.breadcrumb a:hover {
  color: var(--brand-ink);
}

.breadcrumb > span {
  overflow: hidden;
  max-width: 180px;
  text-overflow: ellipsis;
  color: var(--muted);
}

.work-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.52fr) minmax(300px, 0.78fr);
  gap: clamp(24px, 4vw, 52px);
  align-items: start;
}

.work-stage__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.work-stage__count {
  font-size: 0.7rem;
  color: var(--faint);
}

.work-stage__main {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: clamp(420px, 70vh, 820px);
  overflow: hidden;
  cursor: zoom-in;
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  /* Let vertical scrolling stay native while horizontal swipes come to us. */
  touch-action: pan-y;
}

.work-stage__main :deep(.artwork-image) {
  width: 100%;
  height: 100%;
  aspect-ratio: auto !important;
}

.work-stage__main :deep(.artwork-image__img) {
  object-fit: contain;
}

.work-stage__zoom {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: inline-flex;
  gap: 5px;
  align-items: center;
  padding: 6px 10px;
  font-size: 0.66rem;
  color: var(--ink-2);
  background: var(--surface-glass);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  opacity: 0;
  transition: opacity 0.2s var(--ease);
  backdrop-filter: blur(8px);
}

.work-stage__main:hover .work-stage__zoom {
  opacity: 1;
}

.work-stage__thumbs {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  overflow-x: auto;
  scrollbar-width: thin;
}

.work-stage__thumb {
  flex: none;
  width: 72px;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  opacity: 0.55;
  transition:
    opacity 0.2s var(--ease),
    border-color 0.2s var(--ease);
}

.work-stage__thumb :deep(.artwork-image) {
  aspect-ratio: 1 !important;
}

.work-stage__thumb:hover {
  opacity: 0.85;
}

.work-stage__thumb.is-active {
  opacity: 1;
  border-color: var(--brand);
}

.work-stage__hint {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-top: 10px;
  font-size: 0.65rem;
  color: var(--faint);
}

.work-stage__hint-touch {
  display: none;
}

@media (hover: none), (pointer: coarse) {
  .work-stage__hint-more,
  .work-stage__hint-keys {
    display: none;
  }

  .work-stage__hint-touch {
    display: inline;
  }
}

.work-info {
  position: sticky;
  top: calc(var(--header-height) + 24px);
  padding: 24px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
}

.work-info__series {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  font-size: 0.7rem;
  font-weight: 650;
  letter-spacing: 0.06em;
  color: var(--brand-ink);
  text-transform: uppercase;
}

.work-info__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.work-info__title {
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: clamp(2rem, 4vw, 3.1rem);
  font-weight: 600;
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.author-chip {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 10px;
  margin-top: 20px;
  background: var(--bg-subtle);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  transition:
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease);
}

.author-chip:hover {
  background: var(--brand-softer);
  border-color: color-mix(in srgb, var(--brand) 18%, var(--line));
}

.author-chip__avatar {
  display: grid;
  flex: none;
  width: 40px;
  height: 40px;
  font-family: var(--font-display);
  font-size: 1.3rem;
  color: var(--brand-ink);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 50%;
  place-items: center;
}

.author-chip__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.author-chip__name {
  overflow: hidden;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.author-chip__label {
  font-size: 0.66rem;
  color: var(--faint);
}

.author-chip > svg {
  flex: none;
  color: var(--faint);
}

.work-info__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  align-items: center;
  margin-top: 18px;
}

.work-info__icon-btn {
  width: 38px;
  padding: 0;
}

.work-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  margin-top: 22px;
  border-top: 1px solid var(--line);
}

.work-meta > div {
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.work-meta > div:nth-child(odd) {
  padding-right: 10px;
}

.work-meta > div:nth-child(even) {
  padding-left: 12px;
  border-left: 1px solid var(--line);
}

.work-meta dt {
  font-size: 0.62rem;
  color: var(--faint);
}

.work-meta dd {
  margin-top: 3px;
  font-size: 0.8rem;
  color: var(--ink-2);
}

.work-meta__pop {
  display: inline-flex;
  gap: 3px;
  align-items: center;
  color: var(--gold);
}

.work-meta__link {
  color: var(--brand-ink);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--brand) 35%, transparent);
  text-underline-offset: 3px;
}

.work-tags {
  margin-top: 20px;
}

.work-tags__label {
  display: block;
  margin-bottom: 8px;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--faint);
  text-transform: uppercase;
}

.work-tags__list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.work-info__note {
  padding-top: 16px;
  margin-top: 20px;
  font-size: 0.66rem;
  line-height: 1.7;
  color: var(--faint);
  border-top: 1px solid var(--line);
}

.related {
  margin-top: clamp(56px, 9vw, 100px);
}

.work-nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  padding-top: clamp(40px, 6vw, 60px);
  margin-top: clamp(40px, 6vw, 60px);
  border-top: 1px solid var(--line);
}

.work-nav__item {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 10px;
  border-radius: var(--radius-md);
  transition: background-color 0.2s var(--ease);
}

.work-nav__item:hover {
  background: var(--surface);
}

.work-nav__item--next {
  justify-content: flex-end;
  text-align: right;
}

.work-nav__thumb {
  display: block;
  flex: none;
  width: 58px;
  overflow: hidden;
  border-radius: var(--radius-sm);
}

.work-nav__thumb :deep(.artwork-image) {
  aspect-ratio: 1 !important;
}

.work-nav__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.work-nav__text span {
  font-size: 0.65rem;
  color: var(--faint);
}

.work-nav__text strong {
  overflow: hidden;
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.work-nav__spacer {
  display: block;
}

@media (max-width: 1000px) {
  .work-layout {
    grid-template-columns: 1fr;
  }

  .work-info {
    position: static;
  }

  .work-stage__main {
    height: clamp(340px, 58vh, 620px);
  }
}

@media (max-width: 640px) {
  .breadcrumb {
    padding-bottom: 16px;
  }

  .work-stage__main {
    height: min(62vh, 520px);
  }

  .work-info {
    padding: 20px;
  }

  .work-nav {
    grid-template-columns: 1fr;
  }

  .work-nav__item--next {
    display: none;
  }

  .work-stage__hint {
    flex-direction: column;
    gap: 2px;
    align-items: flex-start;
  }
}

/* Wide and short: use the horizontal space, keep the artwork visible. */
@media (min-aspect-ratio: 16 / 9) and (min-width: 1000px) {
  .work-layout {
    grid-template-columns: minmax(0, 1.62fr) minmax(300px, 0.7fr);
  }

  .work-stage__main {
    height: min(74vh, 760px);
  }
}

@media (orientation: landscape) and (max-height: 620px) {
  .work-page {
    padding-top: 6px;
  }

  .breadcrumb {
    padding-bottom: 12px;
  }

  .work-stage__main {
    height: 78vh;
  }

  .work-info {
    position: static;
  }

  .work-stage__thumbs {
    margin-top: 6px;
  }

  .work-stage__hint {
    margin-top: 6px;
  }
}
</style>
