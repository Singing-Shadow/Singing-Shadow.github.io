<script setup lang="ts">
import { ChevronRight, Flame } from '@lucide/vue'
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import ArtworkGrid from '@/components/ArtworkGrid.vue'
import ArtworkImage from '@/components/ArtworkImage.vue'
import { usePageMeta } from '@/composables/usePageMeta'
import { artworksBySeries, artworksById, getSeries, series } from '@/data/catalog'
import { seriesMeta } from '@/data/site'
import type { SortMode } from '@/data/types'
import { formatPopularity } from '@/lib/format'
import { sortArtworks } from '@/lib/search'
import NotFoundView from '@/views/NotFoundView.vue'

const route = useRoute()
const name = computed(() => String(route.params.name ?? ''))
const item = computed(() => getSeries(name.value))
const meta = computed(() => seriesMeta(name.value))
const cover = computed(() => {
  const entry = item.value
  if (!entry) return undefined
  return artworksById.get(entry.coverId)?.cover
})
const works = computed(() => artworksBySeries(name.value))
const sort = ref<SortMode>('latest')
const sorted = computed(() => sortArtworks(works.value, sort.value))

usePageMeta(() => {
  if (!item.value) return { title: '系列不存在', noindex: true, path: route.fullPath }
  return {
    title: `${item.value.name} 系列`,
    description: `${meta.value.description} Pising 收录该系列共 ${item.value.count} 幅作品。`,
    image: item.value && artworksById.get(item.value.coverId)?.cover.src,
    path: `/series/${encodeURIComponent(item.value.name)}`,
  }
})

const otherSeries = computed(() => series.filter((entry) => entry.name !== name.value).slice(0, 5))
</script>

<template>
  <div v-if="item" class="series-page">
    <header class="series-hero">
      <div class="series-hero__bg">
        <ArtworkImage
          v-if="cover"
          :image="cover"
          :alt="`${item.name} 系列封面`"
          sizes="100vw"
          eager
        />
      </div>
      <span class="series-hero__shade" aria-hidden="true"></span>

      <div class="container-wide series-hero__inner">
        <nav class="breadcrumb" aria-label="面包屑">
          <RouterLink to="/">首页</RouterLink>
          <ChevronRight :size="13" aria-hidden="true" />
          <RouterLink to="/gallery">画廊</RouterLink>
          <ChevronRight :size="13" aria-hidden="true" />
          <span aria-current="page">{{ item.name }}</span>
        </nav>

        <p class="series-hero__eyebrow">Series</p>
        <h1>{{ item.name }}</h1>
        <p class="series-hero__description">{{ meta.description }}</p>
        <div class="series-hero__stats">
          <span
            ><strong>{{ item.count }}</strong> 幅作品</span
          >
          <span
            ><strong>{{ item.topAuthor }}</strong> 主要作者</span
          >
          <span v-if="item.popularity > 0" class="series-hero__pop">
            <Flame :size="13" aria-hidden="true" />
            最高 {{ formatPopularity(item.popularity) }} 收藏
          </span>
        </div>
      </div>
    </header>

    <div class="container-wide series-page__body">
      <div class="series-page__toolbar">
        <p>共 {{ works.length }} 幅作品</p>
        <div class="series-page__sort" role="group" aria-label="排序">
          <button
            type="button"
            class="chip"
            :aria-pressed="sort === 'latest'"
            @click="sort = 'latest'"
          >
            最近收录
          </button>
          <button
            type="button"
            class="chip"
            :aria-pressed="sort === 'popular'"
            @click="sort = 'popular'"
          >
            收藏热度
          </button>
          <button
            type="button"
            class="chip"
            :aria-pressed="sort === 'title'"
            @click="sort = 'title'"
          >
            标题
          </button>
        </div>
      </div>

      <ArtworkGrid :works="sorted" />

      <section class="series-more">
        <h2>其他系列</h2>
        <div class="series-more__list">
          <RouterLink
            v-for="entry in otherSeries"
            :key="entry.name"
            :to="{ name: 'series', params: { name: entry.name } }"
            class="series-more__item"
          >
            <span>{{ entry.name }}</span>
            <small>{{ entry.count }} 幅</small>
          </RouterLink>
        </div>
      </section>
    </div>
  </div>

  <NotFoundView v-else />
</template>

<style scoped>
.series-page {
  padding-bottom: 40px;
}

.series-hero {
  position: relative;
  min-height: clamp(360px, 48vw, 520px);
  overflow: hidden;
}

.series-hero__bg {
  position: absolute;
  inset: 0;
}

.series-hero__bg :deep(.artwork-image) {
  width: 100%;
  height: 100%;
  aspect-ratio: auto !important;
}

.series-hero__shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(9, 12, 17, 0.88), rgba(9, 12, 17, 0.42) 58%, rgba(9, 12, 17, 0.25)),
    linear-gradient(0deg, rgba(9, 12, 17, 0.76), transparent 50%);
}

.series-hero__inner {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: clamp(360px, 48vw, 520px);
  padding-top: 24px;
  padding-bottom: clamp(32px, 5vw, 56px);
  color: #fff;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: auto;
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.55);
}

.breadcrumb a:hover {
  color: #fff;
}

.series-hero__eyebrow {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: rgba(255, 255, 255, 0.6);
  text-transform: uppercase;
}

.series-hero__inner h1 {
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: clamp(3rem, 8vw, 6rem);
  font-weight: 600;
  line-height: 0.95;
  letter-spacing: -0.03em;
}

.series-hero__description {
  max-width: 48ch;
  margin-top: 12px;
  font-size: 0.9rem;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.72);
}

.series-hero__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  align-items: center;
  margin-top: 20px;
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.6);
}

.series-hero__stats strong {
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 600;
  color: #fff;
}

.series-hero__pop {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  color: #ffd28a;
}

.series-page__body {
  padding-top: clamp(28px, 4vw, 44px);
}

.series-page__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: clamp(20px, 3vw, 32px);
}

.series-page__toolbar p {
  font-size: 0.74rem;
  color: var(--faint);
}

.series-page__sort {
  display: flex;
  gap: 6px;
}

.series-more {
  padding-top: clamp(40px, 6vw, 60px);
  margin-top: clamp(40px, 6vw, 60px);
  border-top: 1px solid var(--line);
}

.series-more h2 {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 600;
}

.series-more__list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.series-more__item {
  display: inline-flex;
  gap: 8px;
  align-items: baseline;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  transition: border-color 0.2s var(--ease);
}

.series-more__item:hover {
  border-color: var(--line-strong);
}

.series-more__item span {
  font-size: 0.82rem;
  font-weight: 550;
}

.series-more__item small {
  font-size: 0.66rem;
  color: var(--faint);
}
</style>
