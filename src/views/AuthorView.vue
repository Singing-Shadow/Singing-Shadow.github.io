<script setup lang="ts">
import { ArrowUpRight, ChevronRight, Flame } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import ArtworkGrid from '@/components/ArtworkGrid.vue'
import { usePageMeta } from '@/composables/usePageMeta'
import { artworksByAuthor, authors, getAuthor } from '@/data/catalog'
import { formatPopularity, initialOf } from '@/lib/format'
import NotFoundView from '@/views/NotFoundView.vue'

const route = useRoute()
const name = computed(() => String(route.params.name ?? ''))
const author = computed(() => getAuthor(name.value))
const works = computed(() => artworksByAuthor(name.value))
const seriesList = computed(() => {
  const counts = new Map<string, number>()
  works.value.forEach((work) => counts.set(work.series, (counts.get(work.series) ?? 0) + 1))
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([series, count]) => ({ series, count }))
})

usePageMeta(() => {
  if (!author.value) return { title: '作者不存在', noindex: true, path: route.fullPath }
  return {
    title: `${author.value.name} 的作品`,
    description: `Pising 收录的 ${author.value.count} 幅 ${author.value.name} 作品，主要来自 ${author.value.topSeries} 系列。`,
    path: `/authors/${encodeURIComponent(author.value.name)}`,
  }
})

const peers = computed(() =>
  authors
    .filter((item) => item.name !== name.value && item.topSeries === author.value?.topSeries)
    .slice(0, 6),
)
</script>

<template>
  <div v-if="author" class="author-page">
    <div class="container-wide">
      <nav class="breadcrumb" aria-label="面包屑">
        <RouterLink to="/">首页</RouterLink>
        <ChevronRight :size="13" aria-hidden="true" />
        <RouterLink to="/gallery">画廊</RouterLink>
        <ChevronRight :size="13" aria-hidden="true" />
        <span aria-current="page">{{ author.name }}</span>
      </nav>

      <header class="author-header">
        <div class="author-header__avatar" aria-hidden="true">{{ initialOf(author.name) }}</div>
        <div class="author-header__copy">
          <p class="eyebrow">Author</p>
          <h1>{{ author.name }}</h1>
          <p>
            Pising 收录了 {{ author.count }} 幅作品，最常出现于
            <RouterLink :to="{ name: 'series', params: { name: author.topSeries } }">
              {{ author.topSeries }}
            </RouterLink>
            系列。
          </p>
          <div class="author-header__stats">
            <span
              ><strong>{{ author.count }}</strong> 幅作品</span
            >
            <span
              ><strong>{{ seriesList.length }}</strong> 个系列</span
            >
            <span v-if="author.popularity > 0" class="author-header__pop">
              <Flame :size="13" aria-hidden="true" />
              最高 {{ formatPopularity(author.popularity) }} 收藏
            </span>
            <a
              v-if="author.pixivUrl"
              :href="author.pixivUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="author-header__pixiv"
            >
              Pixiv 主页
              <ArrowUpRight :size="13" aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <div class="author-page__chips">
        <RouterLink
          v-for="item in seriesList"
          :key="item.series"
          :to="{ name: 'series', params: { name: item.series } }"
          class="chip"
        >
          {{ item.series }}
          <span class="chip__count">{{ item.count }}</span>
        </RouterLink>
      </div>

      <div class="author-page__grid">
        <ArtworkGrid :works="works" />
      </div>

      <section v-if="peers.length > 0" class="author-peers">
        <h2>同系列的其他作者</h2>
        <div class="author-peers__list">
          <RouterLink
            v-for="peer in peers"
            :key="peer.name"
            :to="{ name: 'author', params: { name: peer.name } }"
            class="author-peers__item"
          >
            <span class="author-peers__avatar" aria-hidden="true">{{ initialOf(peer.name) }}</span>
            <span>
              <strong>{{ peer.name }}</strong>
              <small>{{ peer.count }} 幅作品</small>
            </span>
          </RouterLink>
        </div>
      </section>
    </div>
  </div>

  <NotFoundView v-else />
</template>

<style scoped>
.author-page {
  padding-top: 18px;
  padding-bottom: 40px;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 0 26px;
  font-size: 0.72rem;
  color: var(--faint);
}

.breadcrumb a:hover {
  color: var(--brand-ink);
}

.author-header {
  display: flex;
  gap: clamp(20px, 4vw, 44px);
  align-items: center;
  padding: clamp(24px, 4vw, 40px);
  background: radial-gradient(circle at 92% 8%, var(--brand-soft), transparent 38%), var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xs);
}

.author-header__avatar {
  display: grid;
  flex: none;
  width: clamp(86px, 12vw, 132px);
  height: clamp(86px, 12vw, 132px);
  font-family: var(--font-display);
  font-size: clamp(2.6rem, 5vw, 4rem);
  color: var(--brand-ink);
  background: var(--brand-softer);
  border: 1px solid color-mix(in srgb, var(--brand) 20%, var(--line));
  border-radius: 50%;
  place-items: center;
}

.author-header__copy h1 {
  margin-top: 6px;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 5vw, 3.8rem);
  font-weight: 600;
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.author-header__copy > p:not(.eyebrow) {
  max-width: 52ch;
  margin-top: 10px;
  font-size: 0.88rem;
  line-height: 1.8;
  color: var(--muted);
}

.author-header__copy > p a {
  color: var(--brand-ink);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--brand) 35%, transparent);
  text-underline-offset: 3px;
}

.author-header__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  align-items: center;
  margin-top: 16px;
  font-size: 0.72rem;
  color: var(--faint);
}

.author-header__stats strong {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--ink);
}

.author-header__pop {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  color: var(--gold);
}

.author-header__pixiv {
  display: inline-flex;
  gap: 3px;
  align-items: center;
  color: var(--brand-ink);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--brand) 30%, transparent);
  text-underline-offset: 3px;
}

.author-page__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 22px;
}

.author-page__grid {
  margin-top: clamp(24px, 4vw, 40px);
}

.author-peers {
  padding-top: clamp(40px, 6vw, 60px);
  margin-top: clamp(40px, 6vw, 60px);
  border-top: 1px solid var(--line);
}

.author-peers h2 {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 600;
}

.author-peers__list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 16px;
}

.author-peers__item {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 10px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  transition: border-color 0.2s var(--ease);
}

.author-peers__item:hover {
  border-color: var(--line-strong);
}

.author-peers__avatar {
  display: grid;
  flex: none;
  width: 36px;
  height: 36px;
  font-family: var(--font-display);
  color: var(--brand-ink);
  background: var(--brand-softer);
  border-radius: 50%;
  place-items: center;
}

.author-peers__item > span:last-child {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.author-peers__item strong {
  overflow: hidden;
  font-size: 0.8rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.author-peers__item small {
  font-size: 0.66rem;
  color: var(--faint);
}

@media (max-width: 760px) {
  .author-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .author-peers__list {
    grid-template-columns: 1fr;
  }
}
</style>
