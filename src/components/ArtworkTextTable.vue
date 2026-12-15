<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import type { Artwork } from '@/data/types'
import { formatPopularity } from '@/lib/format'
import { highlightSegments } from '@/lib/search'

const props = withDefaults(
  defineProps<{
    works: Artwork[]
    query?: string
    showIndex?: boolean
  }>(),
  { query: '', showIndex: true },
)

const rows = computed(() =>
  props.works.map((artwork, index) => ({
    artwork,
    index,
    title: highlightSegments(artwork.title, props.query),
  })),
)

function stat(value: number | undefined): string {
  return value && value > 0 ? formatPopularity(value) : '—'
}
</script>

<template>
  <div class="text-table" role="table" aria-label="作品文本总列表">
    <div class="text-table__head" role="row">
      <span v-if="showIndex">#</span>
      <span>作品</span>
      <span>作者</span>
      <span class="text-table__series">系列</span>
      <span class="text-table__tags">标签</span>
      <span class="text-table__num">热度</span>
      <span class="text-table__num">收藏</span>
      <span class="text-table__likes">点赞</span>
    </div>

    <article v-for="row in rows" :key="row.artwork.id" class="text-table__row" role="row">
      <span v-if="showIndex" class="text-table__index">{{
        String(row.index + 1).padStart(2, '0')
      }}</span>
      <div class="text-table__title">
        <RouterLink :to="{ name: 'work', params: { id: row.artwork.id } }">
          <template v-for="(segment, segIndex) in row.title" :key="segIndex">
            <mark v-if="segment.match">{{ segment.text }}</mark>
            <template v-else>{{ segment.text }}</template>
          </template>
        </RouterLink>
      </div>
      <RouterLink
        :to="{ name: 'author', params: { name: row.artwork.author } }"
        class="text-table__author"
      >
        {{ row.artwork.author }}
      </RouterLink>
      <RouterLink
        :to="{ name: 'series', params: { name: row.artwork.series } }"
        class="text-table__series"
      >
        {{ row.artwork.series }}
      </RouterLink>
      <div class="text-table__tags">
        <RouterLink
          v-for="tag in row.artwork.tags.slice(0, 3)"
          :key="tag"
          :to="{ name: 'gallery', query: { tag } }"
          :title="tag"
        >
          #{{ tag }}
        </RouterLink>
      </div>
      <span class="text-table__num">{{ stat(row.artwork.popularity) }}</span>
      <span class="text-table__num">{{ stat(row.artwork.pixiv?.bookmarks) }}</span>
      <span class="text-table__likes">{{ stat(row.artwork.pixiv?.likes) }}</span>
    </article>
  </div>
</template>

<style scoped>
.text-table {
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.text-table__head,
.text-table__row {
  display: grid;
  grid-template-columns:
    36px minmax(0, 2.1fr) minmax(88px, 0.75fr) minmax(80px, 0.65fr) minmax(0, 1.25fr) 64px 64px
    64px;
  gap: 12px;
  align-items: center;
  padding: 10px 14px;
}

.text-table__head {
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--faint);
  background: var(--bg-subtle);
  border-bottom: 1px solid var(--line);
  text-transform: uppercase;
}

.text-table__row {
  border-bottom: 1px solid var(--line);
  transition: background-color 0.15s var(--ease);
}

.text-table__row:last-child {
  border-bottom: 0;
}

.text-table__row:hover {
  background: var(--surface-2);
}

.text-table__index {
  font-family: var(--font-mono);
  font-size: 0.62rem;
  color: var(--faint);
}

.text-table__title {
  min-width: 0;
  font-family: var(--font-display);
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.35;
}

.text-table__title a {
  display: block;
  overflow: hidden;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.text-table__title a:hover {
  color: var(--brand-ink);
}

.text-table__title mark {
  color: inherit;
  background: var(--brand-soft);
  border-radius: 3px;
}

.text-table__author,
.text-table__series {
  overflow: hidden;
  font-size: 0.72rem;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.text-table__author:hover,
.text-table__series:hover {
  color: var(--brand-ink);
}

.text-table__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 3px 6px;
  min-width: 0;
  overflow: hidden;
  font-size: 0.64rem;
  color: var(--faint);
}

.text-table__tags a {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.text-table__tags a:hover {
  color: var(--brand-ink);
}

.text-table__num,
.text-table__likes {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  color: var(--muted);
  text-align: right;
}

@media (max-width: 1080px) {
  .text-table__head,
  .text-table__row {
    grid-template-columns: 32px minmax(0, 2fr) minmax(80px, 0.7fr) minmax(72px, 0.65fr) 62px 62px;
  }

  .text-table__tags,
  .text-table__likes {
    display: none;
  }
}

@media (max-width: 720px) {
  .text-table__head,
  .text-table__row {
    grid-template-columns: 28px minmax(0, 1.7fr) minmax(60px, 0.65fr) 54px 54px;
    gap: 8px;
    padding: 9px 10px;
  }

  .text-table__series {
    display: none;
  }
}

@media (max-width: 480px) {
  .text-table__head,
  .text-table__row {
    grid-template-columns: minmax(0, 1.6fr) minmax(56px, 0.7fr) 50px 50px;
  }

  .text-table__index {
    display: none;
  }
}
</style>
