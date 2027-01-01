<script setup lang="ts">
import { Eye, Heart, Info, Layers, Sparkles, ThumbsUp, Users } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import ArtworkRow from '@/components/ArtworkRow.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import PageHeader from '@/components/PageHeader.vue'
import { usePageMeta } from '@/composables/usePageMeta'
import { useSwipe } from '@/composables/useSwipe'
import { artworkRankings, artworksById, authorRanking, seriesRanking } from '@/data/catalog'
import { seriesMeta } from '@/data/site'
import { formatPopularity, initialOf } from '@/lib/format'
import { ARTWORK_METRICS, METRIC_META, metricValue, type ArtworkMetric } from '@/lib/ranking'

type RankingTab = ArtworkMetric | 'authors' | 'series'

const TAB_META: { value: RankingTab; label: string; icon: typeof Heart }[] = [
  ...ARTWORK_METRICS.map((metric) => ({
    value: metric as RankingTab,
    label: METRIC_META[metric].tab,
    icon:
      METRIC_META[metric].icon === 'heart'
        ? Heart
        : METRIC_META[metric].icon === 'thumb'
          ? ThumbsUp
          : METRIC_META[metric].icon === 'eye'
            ? Eye
            : Sparkles,
  })),
  { value: 'authors', label: '作者榜', icon: Users },
  { value: 'series', label: '系列榜', icon: Layers },
]

const route = useRoute()
const router = useRouter()

function tabFromQuery(): RankingTab {
  const value = typeof route.query.tab === 'string' ? route.query.tab : ''
  return TAB_META.some((item) => item.value === value) ? (value as RankingTab) : 'bookmarks'
}

const activeTab = ref<RankingTab>(tabFromQuery())
const activeMeta = computed(() => TAB_META.find((item) => item.value === activeTab.value)!)
const isArtworkTab = computed(() => ARTWORK_METRICS.includes(activeTab.value as ArtworkMetric))
const activeMetric = computed<ArtworkMetric>(() =>
  isArtworkTab.value ? (activeTab.value as ArtworkMetric) : 'bookmarks',
)
const metric = computed(() => METRIC_META[activeMetric.value])

const works = computed(() => artworkRankings[activeMetric.value])
const podium = computed(() => works.value.slice(0, 3))
const rest = computed(() => works.value.slice(3))

const rankedAuthors = computed(() =>
  authorRanking.filter((author) => (author.bookmarks ?? 0) + (author.likes ?? 0) > 0),
)
const rankedSeries = computed(() =>
  seriesRanking.filter((item) => (item.bookmarks ?? 0) + (item.likes ?? 0) > 0),
)
const authorBoard = computed(() => rankedAuthors.value.slice(0, 3))
const authorRest = computed(() => rankedAuthors.value.slice(3))
const seriesBoard = computed(() => rankedSeries.value.slice(0, 3))
const seriesRest = computed(() => rankedSeries.value.slice(3))
const count = computed(() => {
  if (activeTab.value === 'authors') return rankedAuthors.value.length
  if (activeTab.value === 'series') return rankedSeries.value.length
  return works.value.length
})

const description = computed(() => {
  if (activeTab.value === 'authors') {
    return '按 Pixiv 书签总量排序，同时参考点赞与作品数；只列出有实际数据的作者。'
  }
  if (activeTab.value === 'series') {
    return '按系列内所有作品的 Pixiv 书签总量排序；只列出有实际数据的系列。'
  }
  return metric.value.description
})

watch(
  () => route.query.tab,
  () => {
    activeTab.value = tabFromQuery()
  },
)

function setTab(tab: RankingTab): void {
  if (activeTab.value === tab) return
  activeTab.value = tab
  void router.replace({
    name: 'ranking',
    query: tab === 'bookmarks' ? {} : { tab },
  })
}

/** Horizontal swipes on the content area walk through the boards in tab order. */
const swipe = useSwipe({
  threshold: 60,
  dominance: 1.4,
  shouldIgnore: (target) =>
    target instanceof Element && Boolean(target.closest('.ranking-tabs, [data-swipe-ignore]')),
  onSwipe: (direction) => {
    const index = TAB_META.findIndex((item) => item.value === activeTab.value)
    const next = TAB_META[index + (direction === 'left' ? 1 : -1)]
    if (next) setTab(next.value)
  },
})

function valueOf(id: number): number {
  const artwork = artworksById.get(id)
  if (!artwork) return 0
  return metricValue(artwork, activeMetric.value)
}

function coverOf(coverId: number) {
  return artworksById.get(coverId)?.cover
}

function pickIcon(iconName: 'heart' | 'thumb' | 'eye' | 'spark') {
  if (iconName === 'heart') return Heart
  if (iconName === 'thumb') return ThumbsUp
  if (iconName === 'eye') return Eye
  return Sparkles
}

usePageMeta(() => ({
  title: `排行榜 · ${activeMeta.value.label}`,
  description: description.value,
  path: '/ranking',
}))
</script>

<template>
  <div class="ranking-page">
    <PageHeader eyebrow="Ranking" title="排行榜" :description="description" :count="String(count)">
      <template #actions>
        <RouterLink to="/gallery" class="btn btn--ghost btn--sm">去画廊</RouterLink>
      </template>
    </PageHeader>

    <div
      class="container-wide ranking-page__body"
      @pointerdown="swipe.onPointerDown"
      @pointermove="swipe.onPointerMove"
      @pointerup="swipe.onPointerUp"
      @pointercancel="swipe.onPointerCancel"
    >
      <nav class="ranking-tabs" aria-label="榜单类型">
        <button
          v-for="tab in TAB_META"
          :key="tab.value"
          type="button"
          class="ranking-tab"
          :class="{ 'is-active': activeTab === tab.value }"
          :aria-pressed="activeTab === tab.value"
          @click="setTab(tab.value)"
        >
          <component :is="tab.icon" :size="15" aria-hidden="true" />
          {{ tab.label }}
        </button>
      </nav>

      <template v-if="isArtworkTab">
        <div v-if="podium.length > 0" class="podium">
          <article v-if="podium[0]" class="podium__item podium__item--winner">
            <RouterLink
              :to="{ name: 'work', params: { id: podium[0].id } }"
              class="podium__media podium__media--winner"
              :aria-label="`查看第 1 名《${podium[0].title}》`"
            >
              <ArtworkImage
                :image="podium[0].cover"
                :alt="`${podium[0].title} — ${podium[0].author}`"
                sizes="(max-width: 700px) 88vw, (max-width: 1000px) 90vw, 58vw"
              />
              <span class="podium__shade" aria-hidden="true"></span>
              <span class="podium__rank">01</span>
              <span class="podium__pop">
                <component :is="pickIcon(metric.icon)" :size="13" aria-hidden="true" />
                {{ formatPopularity(valueOf(podium[0].id)) }}
              </span>
              <span class="podium__badge">TOP 1</span>
            </RouterLink>
            <div class="podium__winner-meta">
              <div class="podium__copy">
                <RouterLink
                  :to="{ name: 'work', params: { id: podium[0].id } }"
                  class="podium__title"
                >
                  {{ podium[0].title }}
                </RouterLink>
                <RouterLink
                  :to="{ name: 'author', params: { name: podium[0].author } }"
                  class="podium__author"
                >
                  {{ podium[0].author }}
                </RouterLink>
                <p class="podium__series">
                  <span
                    :style="{ background: seriesMeta(podium[0].series).tone }"
                    aria-hidden="true"
                  ></span>
                  {{ podium[0].series }}
                </p>
              </div>
              <FavoriteButton :artwork-id="podium[0].id" :title="podium[0].title" />
            </div>
          </article>

          <div class="podium__runners">
            <article
              v-for="(artwork, index) in podium.slice(1)"
              :key="artwork.id"
              class="podium__item podium__item--runner"
            >
              <RouterLink
                :to="{ name: 'work', params: { id: artwork.id } }"
                class="podium__media podium__media--runner"
                :aria-label="`查看第 ${index + 2} 名《${artwork.title}》`"
              >
                <ArtworkImage
                  :image="artwork.cover"
                  :alt="`${artwork.title} — ${artwork.author}`"
                  sizes="(max-width: 700px) 80vw, 32vw"
                />
                <span class="podium__shade" aria-hidden="true"></span>
                <span class="podium__rank podium__rank--small">
                  {{ String(index + 2).padStart(2, '0') }}
                </span>
              </RouterLink>

              <div class="podium__runner-info">
                <span class="podium__pop podium__pop--inline">
                  <component :is="pickIcon(metric.icon)" :size="13" aria-hidden="true" />
                  {{ formatPopularity(valueOf(artwork.id)) }}
                </span>
                <RouterLink
                  :to="{ name: 'work', params: { id: artwork.id } }"
                  class="podium__title podium__title--runner"
                >
                  {{ artwork.title }}
                </RouterLink>
                <RouterLink
                  :to="{ name: 'author', params: { name: artwork.author } }"
                  class="podium__author"
                >
                  {{ artwork.author }}
                </RouterLink>
                <div class="podium__runner-actions">
                  <RouterLink
                    :to="{ name: 'series', params: { name: artwork.series } }"
                    class="podium__series-chip"
                  >
                    {{ artwork.series }}
                  </RouterLink>
                  <FavoriteButton :artwork-id="artwork.id" :title="artwork.title" small />
                </div>
              </div>
            </article>
          </div>
        </div>

        <p v-else class="ranking-empty">这个榜单暂时还没有数据。</p>

        <div v-if="rest.length > 0" class="ranking-list">
          <ArtworkRow
            v-for="(artwork, index) in rest"
            :key="artwork.id"
            :artwork="artwork"
            :rank="index + 4"
            :metric="activeMetric"
            :show-tags="false"
          />
        </div>
      </template>

      <template v-else-if="activeTab === 'authors'">
        <div class="people-board">
          <div class="people-podium">
            <article v-for="(author, index) in authorBoard" :key="author.name" class="people-card">
              <span class="people-card__rank">{{ String(index + 1).padStart(2, '0') }}</span>
              <span class="people-card__avatar" aria-hidden="true">{{
                initialOf(author.name)
              }}</span>
              <RouterLink
                :to="{ name: 'author', params: { name: author.name } }"
                class="people-card__name"
              >
                {{ author.name }}
              </RouterLink>
              <p class="people-card__meta">{{ author.count }} 幅作品 · {{ author.topSeries }}</p>
              <div class="people-card__stats">
                <span>
                  <Heart :size="13" aria-hidden="true" />
                  {{ formatPopularity(author.bookmarks ?? 0) }}
                </span>
                <span>
                  <ThumbsUp :size="13" aria-hidden="true" />
                  {{ formatPopularity(author.likes ?? 0) }}
                </span>
              </div>
              <RouterLink
                :to="{ name: 'author', params: { name: author.name } }"
                class="people-card__link"
              >
                查看作者
              </RouterLink>
            </article>
          </div>

          <div class="people-list">
            <div class="people-list__head" aria-hidden="true">
              <span>#</span>
              <span>作者</span>
              <span>作品</span>
              <span>主要系列</span>
              <span>Pixiv 收藏</span>
              <span>Pixiv 点赞</span>
            </div>
            <RouterLink
              v-for="(author, index) in authorRest"
              :key="author.name"
              :to="{ name: 'author', params: { name: author.name } }"
              class="people-row"
            >
              <span class="people-row__rank">{{ String(index + 4).padStart(2, '0') }}</span>
              <strong>{{ author.name }}</strong>
              <span>{{ author.count }} 幅</span>
              <span>{{ author.topSeries }}</span>
              <span class="people-row__num">{{ formatPopularity(author.bookmarks ?? 0) }}</span>
              <span class="people-row__num">{{ formatPopularity(author.likes ?? 0) }}</span>
            </RouterLink>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="people-board">
          <div class="people-podium">
            <article v-for="(item, index) in seriesBoard" :key="item.name" class="people-card">
              <span class="people-card__rank">{{ String(index + 1).padStart(2, '0') }}</span>
              <RouterLink
                :to="{ name: 'series', params: { name: item.name } }"
                class="people-card__cover"
                :aria-label="`查看系列 ${item.name}`"
              >
                <ArtworkImage
                  v-if="coverOf(item.coverId)"
                  :image="coverOf(item.coverId)!"
                  :alt="item.name"
                  sizes="(max-width: 700px) 80vw, 30vw"
                />
              </RouterLink>
              <RouterLink
                :to="{ name: 'series', params: { name: item.name } }"
                class="people-card__name"
              >
                {{ item.name }}
              </RouterLink>
              <p class="people-card__meta">{{ item.count }} 幅 · 代表作者 {{ item.topAuthor }}</p>
              <div class="people-card__stats">
                <span>
                  <Heart :size="13" aria-hidden="true" />
                  {{ formatPopularity(item.bookmarks ?? 0) }}
                </span>
                <span>
                  <ThumbsUp :size="13" aria-hidden="true" />
                  {{ formatPopularity(item.likes ?? 0) }}
                </span>
              </div>
              <RouterLink
                :to="{ name: 'series', params: { name: item.name } }"
                class="people-card__link"
              >
                浏览系列
              </RouterLink>
            </article>
          </div>

          <div class="people-list">
            <div class="people-list__head" aria-hidden="true">
              <span>#</span>
              <span>系列</span>
              <span>作品</span>
              <span>代表作者</span>
              <span>Pixiv 收藏</span>
              <span>Pixiv 点赞</span>
            </div>
            <RouterLink
              v-for="(item, index) in seriesRest"
              :key="item.name"
              :to="{ name: 'series', params: { name: item.name } }"
              class="people-row"
            >
              <span class="people-row__rank">{{ String(index + 4).padStart(2, '0') }}</span>
              <strong>{{ item.name }}</strong>
              <span>{{ item.count }} 幅</span>
              <span>{{ item.topAuthor }}</span>
              <span class="people-row__num">{{ formatPopularity(item.bookmarks ?? 0) }}</span>
              <span class="people-row__num">{{ formatPopularity(item.likes ?? 0) }}</span>
            </RouterLink>
          </div>
        </div>
      </template>

      <div class="ranking-note">
        <Info :size="16" aria-hidden="true" />
        <p v-if="activeTab === 'authors'">
          作者榜按 Pixiv 书签总量排序；作品数据来自抓取时点的点赞、书签与浏览数，之后可能继续变化。
        </p>
        <p v-else-if="activeTab === 'series'">
          系列榜把系列内所有作品的书签与点赞相加；一个系列的作品数量不同，总量并不完全等于单作质量。
        </p>
        <p v-else>
          {{ metric.label }}数据来自 Pixiv 作品详情页；旧作品缺少实际数据时，综合榜按收藏标签折算。
          排行榜只是浏览入口，不是官方排名。
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ranking-page__body {
  padding-top: 8px;
  /* Keep vertical scrolling native; horizontal swipes switch boards. */
  touch-action: pan-y;
}

.ranking-tabs {
  display: flex;
  gap: 4px;
  padding: 5px;
  margin-bottom: clamp(18px, 2.4vw, 28px);
  overflow-x: auto;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-xs);
  scrollbar-width: none;
}

.ranking-tabs::-webkit-scrollbar {
  display: none;
}

.ranking-tab {
  display: inline-flex;
  flex: none;
  gap: 6px;
  align-items: center;
  padding: 8px 15px;
  font-size: 0.78rem;
  font-weight: 550;
  color: var(--muted);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  transition:
    color 0.18s var(--ease),
    background-color 0.18s var(--ease),
    border-color 0.18s var(--ease);
}

.ranking-tab:hover {
  color: var(--ink);
  background: var(--bg-subtle);
}

.ranking-tab.is-active {
  color: var(--brand-ink);
  background: var(--brand-soft);
  border-color: color-mix(in srgb, var(--brand) 18%, var(--line));
}

.podium {
  display: grid;
  grid-template-columns: minmax(0, 1.22fr) minmax(0, 0.78fr);
  gap: clamp(18px, 2.6vw, 32px);
  align-items: stretch;
}

.podium__item {
  min-width: 0;
}

.podium__item--winner {
  display: flex;
  flex-direction: column;
}

.podium__media {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.podium__media :deep(.artwork-image) {
  transition: transform 0.7s var(--ease-out);
}

.podium__media:hover :deep(.artwork-image) {
  transform: scale(1.035);
}

.podium__media--winner :deep(.artwork-image) {
  aspect-ratio: 4 / 5 !important;
}

.podium__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(10, 14, 20, 0.28),
    transparent 34%,
    transparent 58%,
    rgba(10, 14, 20, 0.58)
  );
}

.podium__rank {
  position: absolute;
  top: 14px;
  left: 18px;
  font-family: var(--font-display);
  font-size: clamp(2.6rem, 5vw, 4.4rem);
  font-weight: 600;
  line-height: 1;
  color: rgba(255, 255, 255, 0.94);
  text-shadow: 0 4px 18px rgba(0, 0, 0, 0.24);
}

.podium__rank--small {
  top: 10px;
  left: 12px;
  font-size: 1.7rem;
}

.podium__pop {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: inline-flex;
  gap: 4px;
  align-items: center;
  padding: 4px 9px;
  font-size: 0.68rem;
  font-weight: 650;
  color: #fff;
  background: rgba(12, 16, 22, 0.44);
  border-radius: var(--radius-full);
  backdrop-filter: blur(8px);
}

.podium__badge {
  position: absolute;
  top: 14px;
  right: 14px;
  padding: 4px 9px;
  font-size: 0.62rem;
  font-weight: 650;
  color: #fff;
  background: rgba(12, 16, 22, 0.38);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-full);
  backdrop-filter: blur(8px);
}

.podium__winner-meta {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
  padding-top: 16px;
}

.podium__copy {
  min-width: 0;
}

.podium__title {
  display: block;
  overflow: hidden;
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 2.6vw, 2.2rem);
  line-height: 1.2;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.podium__title--runner {
  display: -webkit-box;
  margin-top: 8px;
  overflow: hidden;
  font-size: clamp(1.05rem, 1.6vw, 1.3rem);
  line-height: 1.3;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.podium__title:hover {
  color: var(--brand-ink);
}

.podium__author {
  display: block;
  margin-top: 3px;
  font-size: 0.76rem;
  color: var(--muted);
}

.podium__author:hover {
  color: var(--brand-ink);
}

.podium__series {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  margin-top: 8px;
  font-size: 0.7rem;
  color: var(--faint);
}

.podium__series span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.podium__runners {
  display: grid;
  grid-template-rows: 1fr 1fr;
  gap: clamp(14px, 1.8vw, 22px);
  min-height: 0;
}

.podium__item--runner {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}

.podium__media--runner {
  width: 100%;
  height: auto;
  border-radius: 0;
  box-shadow: none;
}

.podium__media--runner :deep(.artwork-image) {
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 2 !important;
}

.podium__runner-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  padding: 14px 16px;
}

.podium__pop--inline {
  position: static;
  padding: 3px 8px;
  color: var(--gold);
  background: var(--gold-soft);
  backdrop-filter: none;
}

.podium__runner-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-top: auto;
  padding-top: 12px;
}

.podium__series-chip {
  overflow: hidden;
  font-size: 0.68rem;
  color: var(--faint);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.podium__series-chip:hover {
  color: var(--brand-ink);
}

.ranking-list {
  margin-top: clamp(20px, 3vw, 32px);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.ranking-note {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 14px 16px;
  margin-top: clamp(28px, 5vw, 48px);
  color: var(--muted);
  background: var(--brand-softer);
  border: 1px solid color-mix(in srgb, var(--brand) 14%, var(--line));
  border-radius: var(--radius-md);
}

.ranking-note svg {
  flex: none;
  margin-top: 2px;
  color: var(--brand);
}

.ranking-note p {
  font-size: 0.76rem;
  line-height: 1.75;
}

.ranking-empty {
  padding: 60px 20px;
  color: var(--muted);
  text-align: center;
  background: var(--surface);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-lg);
}

/* Author / series boards */
.people-board {
  display: flex;
  flex-direction: column;
  gap: clamp(18px, 2.4vw, 28px);
}

.people-podium {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(14px, 2vw, 22px);
}

.people-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  padding: 20px;
  overflow: hidden;
  background:
    radial-gradient(circle at 94% 0%, var(--brand-softer), transparent 46%), var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}

.people-card__rank {
  position: absolute;
  top: 12px;
  right: 14px;
  font-family: var(--font-display);
  font-size: 1.9rem;
  font-weight: 600;
  line-height: 1;
  color: var(--line-strong);
}

.people-card__avatar {
  display: grid;
  width: 54px;
  height: 54px;
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 600;
  color: var(--brand-ink);
  background: var(--brand-soft);
  border: 1px solid color-mix(in srgb, var(--brand) 16%, var(--line));
  border-radius: 50%;
  place-items: center;
}

.people-card__cover {
  display: block;
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-md);
}

.people-card__cover :deep(.artwork-image) {
  aspect-ratio: 16 / 10 !important;
}

.people-card__name {
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--ink);
}

.people-card__name:hover {
  color: var(--brand-ink);
}

.people-card__meta {
  margin-top: 4px;
  font-size: 0.7rem;
  line-height: 1.6;
  color: var(--muted);
}

.people-card__stats {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-top: 12px;
  font-size: 0.7rem;
  color: var(--gold);
}

.people-card__stats span {
  display: inline-flex;
  gap: 4px;
  align-items: center;
}

.people-card__link {
  margin-top: auto;
  padding-top: 14px;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--brand-ink);
}

.people-card__link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.people-list {
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.people-list__head,
.people-row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1.8fr) 70px minmax(0, 1fr) 96px 96px;
  gap: 14px;
  align-items: center;
  padding: 11px 16px;
}

.people-list__head {
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--faint);
  background: var(--bg-subtle);
  border-bottom: 1px solid var(--line);
  text-transform: uppercase;
}

.people-row {
  border-bottom: 1px solid var(--line);
  transition: background-color 0.15s var(--ease);
}

.people-row:last-child {
  border-bottom: 0;
}

.people-row:hover {
  background: var(--surface-2);
}

.people-row__rank {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  color: var(--faint);
}

.people-row strong {
  overflow: hidden;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.people-row > span {
  overflow: hidden;
  font-size: 0.72rem;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.people-row .people-row__num {
  font-family: var(--font-mono);
  font-size: 0.66rem;
  color: var(--gold);
  text-align: right;
}

@media (max-width: 980px) {
  .podium {
    grid-template-columns: 1fr;
  }

  .podium__media--winner {
    width: min(100%, 560px);
  }

  .podium__runners {
    grid-template-columns: 1fr 1fr;
    grid-template-rows: auto;
  }

  .podium__media--runner :deep(.artwork-image) {
    aspect-ratio: 4 / 3 !important;
    height: auto;
  }

  .people-podium {
    grid-template-columns: 1fr;
  }

  .people-list__head,
  .people-row {
    grid-template-columns: 36px minmax(0, 1.6fr) 64px minmax(0, 1fr) 84px;
  }

  .people-list__head span:last-child,
  .people-row > span:last-child {
    display: none;
  }
}

@media (max-width: 640px) {
  .podium__runners {
    grid-template-columns: 1fr;
  }

  .podium__media--winner {
    width: 100%;
  }

  .podium__media--winner :deep(.artwork-image) {
    aspect-ratio: 4 / 3 !important;
  }

  .podium__winner-meta {
    padding-top: 12px;
  }

  .ranking-tab {
    padding: 7px 11px;
    font-size: 0.72rem;
  }

  .people-list__head {
    display: none;
  }

  .people-row {
    grid-template-columns: 28px minmax(0, 1fr) 64px;
    gap: 8px;
    padding: 10px 12px;
  }

  .people-row > span:nth-child(4),
  .people-row > span:nth-child(5),
  .people-row > span:nth-child(6) {
    display: none;
  }

  .people-row__rank {
    grid-column: 1;
  }
}
</style>
