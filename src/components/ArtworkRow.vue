<script setup lang="ts">
import { Eye, Flame, Heart, Sparkles, ThumbsUp } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import type { Artwork } from '@/data/types'
import { seriesMeta } from '@/data/site'
import { formatPopularity } from '@/lib/format'
import { metricValue, overallScore, type ArtworkMetric } from '@/lib/ranking'
import { highlightSegments } from '@/lib/search'

type RowMetric = 'popularity' | ArtworkMetric

const props = withDefaults(
  defineProps<{
    artwork: Artwork
    rank?: number
    query?: string
    showTags?: boolean
    metric?: RowMetric
  }>(),
  { rank: 0, query: '', showTags: true, metric: 'popularity' },
)

const tone = computed(() => seriesMeta(props.artwork.series).tone)
const segments = computed(() => highlightSegments(props.artwork.title, props.query))
const workTo = computed(() => ({ name: 'work', params: { id: props.artwork.id } }))
const authorTo = computed(() => ({ name: 'author', params: { name: props.artwork.author } }))
const seriesTo = computed(() => ({ name: 'series', params: { name: props.artwork.series } }))

const metricConfig = computed(() => {
  switch (props.metric) {
    case 'bookmarks':
      return {
        icon: Heart,
        label: 'Pixiv 收藏',
        value: maybe(metricValue(props.artwork, 'bookmarks')),
      }
    case 'likes':
      return {
        icon: ThumbsUp,
        label: 'Pixiv 点赞',
        value: maybe(metricValue(props.artwork, 'likes')),
      }
    case 'views':
      return { icon: Eye, label: 'Pixiv 浏览', value: maybe(metricValue(props.artwork, 'views')) }
    case 'overall':
      return { icon: Sparkles, label: '综合热度', value: maybe(overallScore(props.artwork)) }
    case 'popularity':
    default:
      return { icon: Flame, label: '收藏热度', value: maybe(props.artwork.popularity) }
  }
})

function maybe(value: number): number {
  return value > 0 ? value : 0
}
</script>

<template>
  <article class="artwork-row" :class="{ 'artwork-row--ranked': rank > 0 }">
    <span v-if="rank > 0" class="artwork-row__rank">{{ String(rank).padStart(2, '0') }}</span>

    <RouterLink :to="workTo" class="artwork-row__thumb" tabindex="-1" aria-hidden="true">
      <ArtworkImage :image="artwork.cover" :alt="artwork.title" sizes="120px" fit="cover" />
    </RouterLink>

    <div class="artwork-row__main">
      <RouterLink :to="workTo" class="artwork-row__title">
        <template v-for="(segment, index) in segments" :key="`${segment.text}-${index}`">
          <mark v-if="segment.match">{{ segment.text }}</mark>
          <template v-else>{{ segment.text }}</template>
        </template>
      </RouterLink>
      <div class="artwork-row__inline-meta">
        <RouterLink :to="authorTo">{{ artwork.author }}</RouterLink>
        <span aria-hidden="true">·</span>
        <RouterLink :to="seriesTo">{{ artwork.series }}</RouterLink>
      </div>
    </div>

    <RouterLink :to="authorTo" class="artwork-row__author">{{ artwork.author }}</RouterLink>

    <RouterLink v-if="rank === 0" :to="seriesTo" class="artwork-row__series">
      <span class="artwork-row__dot" :style="{ background: tone }" aria-hidden="true"></span>
      {{ artwork.series }}
    </RouterLink>

    <div v-if="rank === 0 && showTags" class="artwork-row__tags">
      <RouterLink
        v-for="tag in artwork.tags.slice(0, 2)"
        :key="tag"
        :to="{ name: 'gallery', query: { tag } }"
        class="tag"
        :title="tag"
      >
        {{ tag }}
      </RouterLink>
      <span v-if="artwork.tags.length > 2" class="artwork-row__more"
        >+{{ artwork.tags.length - 2 }}</span
      >
    </div>

    <span class="artwork-row__pop" :title="metricConfig.label">
      <template v-if="metricConfig.value > 0">
        <component :is="metricConfig.icon" :size="12" aria-hidden="true" />
        {{ formatPopularity(metricConfig.value) }}
      </template>
      <template v-else>—</template>
    </span>

    <FavoriteButton :artwork-id="artwork.id" :title="artwork.title" small />
  </article>
</template>

<style scoped>
.artwork-row {
  display: grid;
  grid-template-columns:
    82px minmax(0, 2.2fr) minmax(90px, 0.8fr) minmax(90px, 0.8fr) minmax(0, 1.35fr) 82px
    38px;
  gap: 18px;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid var(--line);
  transition: background-color 0.2s var(--ease);
}

.artwork-row:hover {
  background: var(--surface-2);
}

.artwork-row--ranked {
  grid-template-columns: 48px 82px minmax(0, 2fr) minmax(80px, 0.7fr) 82px 38px;
}

.artwork-row__rank {
  font-family: var(--font-display);
  font-size: 1.5rem;
  color: var(--faint);
}

.artwork-row__thumb {
  display: block;
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-sm);
}

.artwork-row__thumb :deep(.artwork-image) {
  aspect-ratio: 4 / 3 !important;
}

.artwork-row__main {
  min-width: 0;
}

.artwork-row__title {
  display: block;
  overflow: hidden;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.artwork-row__title:hover {
  color: var(--brand-ink);
}

.artwork-row__inline-meta {
  display: none;
  gap: 6px;
  align-items: center;
  margin-top: 4px;
  font-size: 0.72rem;
  color: var(--muted);
}

.artwork-row__author,
.artwork-row__series {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  overflow: hidden;
  font-size: 0.78rem;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.artwork-row__author:hover,
.artwork-row__series:hover {
  color: var(--brand-ink);
}

.artwork-row__dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.artwork-row__tags {
  display: flex;
  gap: 5px;
  align-items: center;
  min-width: 0;
  overflow: hidden;
}

.artwork-row__tags .tag {
  flex: 0 1 auto;
  max-width: 118px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.artwork-row__more {
  font-size: 0.68rem;
  color: var(--faint);
}

.artwork-row__pop {
  display: inline-flex;
  gap: 3px;
  align-items: center;
  font-size: 0.72rem;
  color: var(--gold);
}

@media (max-width: 1080px) {
  .artwork-row {
    grid-template-columns: minmax(0, 1fr) 38px;
  }

  .artwork-row--ranked {
    grid-template-columns: 40px minmax(0, 1fr) 38px;
  }

  .artwork-row__thumb,
  .artwork-row__author,
  .artwork-row__series,
  .artwork-row__tags,
  .artwork-row__pop {
    display: none;
  }

  .artwork-row__inline-meta {
    display: flex;
  }
}

@media (max-width: 560px) {
  .artwork-row {
    grid-template-columns: minmax(0, 1fr) 38px;
    padding: 10px 4px;
  }

  .artwork-row__rank {
    display: none;
  }

  .artwork-row--ranked {
    grid-template-columns: minmax(0, 1fr) 38px;
  }
}
</style>
