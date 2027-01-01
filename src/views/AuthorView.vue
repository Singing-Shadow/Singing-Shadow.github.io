<script setup lang="ts">
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flame,
  Globe,
  Heart,
  Link2,
  ThumbsUp,
} from '@lucide/vue'
import { computed, ref } from 'vue'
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
const bioExpanded = ref(false)
const bioLong = computed(() => (author.value?.bio?.length ?? 0) > 220)
const bioShort = computed(() => {
  const bio = author.value?.bio ?? ''
  return bioLong.value && !bioExpanded.value ? `${bio.slice(0, 220).trimEnd()}…` : bio
})
const seriesList = computed(() => {
  const counts = new Map<string, number>()
  works.value.forEach((work) => counts.set(work.series, (counts.get(work.series) ?? 0) + 1))
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([series, count]) => ({ series, count }))
})

usePageMeta(() => {
  if (!author.value) return { title: '作者不存在', path: route.fullPath }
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
            <span v-if="author.totalIllusts">
              <strong>{{ formatPopularity(author.totalIllusts) }}</strong> Pixiv 插画
            </span>
            <span
              ><strong>{{ seriesList.length }}</strong> 个系列</span
            >
            <span v-if="author.popularity > 0" class="author-header__pop">
              <Flame :size="13" aria-hidden="true" />
              最高 {{ formatPopularity(author.popularity) }} 收藏
            </span>
            <span v-if="(author.bookmarks ?? 0) > 0" class="author-header__pop">
              <Heart :size="13" aria-hidden="true" />
              {{ formatPopularity(author.bookmarks ?? 0) }} 书签
            </span>
            <span v-if="(author.likes ?? 0) > 0" class="author-header__pop">
              <ThumbsUp :size="13" aria-hidden="true" />
              {{ formatPopularity(author.likes ?? 0) }} 点赞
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

      <section v-if="author.bio || author.webpage || author.twitterUrl" class="author-about">
        <div class="author-about__label">
          <p class="eyebrow">About the artist</p>
          <h2>关于 {{ author.name }}</h2>
        </div>
        <div class="author-about__body">
          <p v-if="author.bio" class="author-about__bio">{{ bioShort }}</p>
          <button
            v-if="bioLong"
            type="button"
            class="author-about__toggle"
            :aria-expanded="bioExpanded"
            @click="bioExpanded = !bioExpanded"
          >
            {{ bioExpanded ? '收起简介' : '展开完整简介' }}
            <ChevronUp v-if="bioExpanded" :size="13" aria-hidden="true" />
            <ChevronDown v-else :size="13" aria-hidden="true" />
          </button>
          <div class="author-about__links">
            <a
              v-if="author.pixivUrl"
              :href="author.pixivUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="author-about__link"
            >
              <BookOpen :size="14" aria-hidden="true" />
              Pixiv 主页
              <span v-if="author.totalIllusts">· {{ author.totalIllusts }} 幅插画</span>
              <ArrowUpRight :size="12" aria-hidden="true" />
            </a>
            <a
              v-if="author.twitterUrl"
              :href="author.twitterUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="author-about__link"
            >
              <Link2 :size="14" aria-hidden="true" />
              Twitter / X
              <ArrowUpRight :size="12" aria-hidden="true" />
            </a>
            <a
              v-if="author.webpage"
              :href="author.webpage"
              target="_blank"
              rel="noopener noreferrer"
              class="author-about__link"
            >
              <Globe :size="14" aria-hidden="true" />
              个人主页
              <ArrowUpRight :size="12" aria-hidden="true" />
            </a>
          </div>
          <p v-if="author.pixivUrl" class="author-about__source">
            简介、外部链接与插画数来自 Pixiv 公开主页<template v-if="author.profileUpdatedAt">
              （资料更新于 {{ author.profileUpdatedAt }}）</template
            >；收藏与点赞数据会随画师主页更新。
          </p>
        </div>
      </section>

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

.author-about {
  display: grid;
  grid-template-columns: minmax(160px, 0.28fr) minmax(0, 1fr);
  gap: clamp(20px, 4vw, 48px);
  align-items: start;
  padding: 22px;
  margin-top: 6px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}

.author-about__label h2 {
  margin-top: 6px;
  font-family: var(--font-display);
  font-size: clamp(1.2rem, 2vw, 1.5rem);
  font-weight: 600;
  line-height: 1.3;
}

.author-about__body {
  min-width: 0;
}

.author-about__bio {
  max-width: 72ch;
  font-size: 0.82rem;
  line-height: 1.85;
  color: var(--ink-2);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.author-about__toggle {
  display: inline-flex;
  gap: 3px;
  align-items: center;
  margin-top: 6px;
  font-size: 0.7rem;
  color: var(--brand-ink);
}

.author-about__toggle:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.author-about__links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.author-about__source {
  margin-top: 14px;
  font-size: 0.68rem;
  line-height: 1.7;
  color: var(--faint);
}

.author-about__link {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  padding: 6px 10px;
  font-size: 0.7rem;
  color: var(--muted);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  transition:
    color 0.18s var(--ease),
    border-color 0.18s var(--ease);
}

.author-about__link:hover {
  color: var(--brand-ink);
  border-color: color-mix(in srgb, var(--brand) 28%, var(--line));
}

.author-about__link span {
  color: var(--faint);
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

  .author-about {
    grid-template-columns: 1fr;
    padding: 18px;
  }

  .author-peers__list {
    grid-template-columns: 1fr;
  }
}
</style>
