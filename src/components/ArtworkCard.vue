<script setup lang="ts">
import { Flame, Images, Pin } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import { useFavorites } from '@/composables/useFavorites'
import type { Artwork } from '@/data/types'
import { seriesMeta } from '@/data/site'
import { formatPopularity } from '@/lib/format'
import { highlightSegments } from '@/lib/search'

const props = withDefaults(
  defineProps<{
    artwork: Artwork
    query?: string
    pinnable?: boolean
  }>(),
  { query: '', pinnable: false },
)

const favorites = useFavorites()
const pinned = computed(() => favorites.isPinned(props.artwork.id))

const tone = computed(() => seriesMeta(props.artwork.series).tone)
const segments = computed(() => highlightSegments(props.artwork.title, props.query))
const workTo = computed(() => ({ name: 'work', params: { id: props.artwork.id } }))
const authorTo = computed(() => ({ name: 'author', params: { name: props.artwork.author } }))
const popularityTitle = computed(() =>
  props.artwork.pixiv?.bookmarks ? 'Pixiv 书签' : 'Pixiv 收藏标签推算',
)
const displayPopularity = computed(() => props.artwork.pixiv?.bookmarks || props.artwork.popularity)
</script>

<template>
  <article class="artwork-card" :class="{ 'is-pinned': pinnable && pinned }">
    <div class="artwork-card__frame">
      <RouterLink
        :to="workTo"
        class="artwork-card__media"
        :aria-label="`查看《${artwork.title}》，作者 ${artwork.author}`"
      >
        <ArtworkImage
          :image="artwork.cover"
          :alt="`${artwork.title} — ${artwork.author}`"
          sizes="(max-width: 480px) 46vw, (max-width: 768px) 45vw, (max-width: 1100px) 31vw, 23vw"
        />
        <span class="artwork-card__shade" aria-hidden="true"></span>
        <span class="artwork-card__series" :style="{ '--tone': tone }">
          <span class="artwork-card__series-dot" aria-hidden="true"></span>
          {{ artwork.series }}
        </span>
        <span v-if="artwork.imageCount > 1" class="artwork-card__multi" title="多图作品">
          <Images :size="13" aria-hidden="true" />
          {{ artwork.imageCount }}
        </span>
      </RouterLink>

      <button
        v-if="pinnable"
        type="button"
        class="artwork-card__pin"
        :class="{ 'is-pinned': pinned }"
        :aria-pressed="pinned"
        :aria-label="pinned ? `取消置顶《${artwork.title}》` : `置顶《${artwork.title}》`"
        :title="pinned ? '取消置顶' : '置顶到收藏夹最前'"
        @click="favorites.togglePin(artwork.id)"
      >
        <Pin :size="14" :fill="pinned ? 'currentColor' : 'none'" aria-hidden="true" />
      </button>

      <FavoriteButton
        class="artwork-card__favorite"
        :artwork-id="artwork.id"
        :title="artwork.title"
        small
      />
    </div>

    <div class="artwork-card__meta">
      <RouterLink :to="workTo" class="artwork-card__title" :title="artwork.title">
        <template v-for="(segment, index) in segments" :key="`${segment.text}-${index}`">
          <mark v-if="segment.match">{{ segment.text }}</mark>
          <template v-else>{{ segment.text }}</template>
        </template>
      </RouterLink>
      <div class="artwork-card__sub">
        <RouterLink :to="authorTo" class="artwork-card__author">{{ artwork.author }}</RouterLink>
        <span v-if="displayPopularity > 0" class="artwork-card__pop" :title="popularityTitle">
          <Flame :size="12" aria-hidden="true" />
          {{ formatPopularity(displayPopularity) }}
        </span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.artwork-card {
  position: relative;
  break-inside: avoid;
  padding-bottom: 22px;
}

.artwork-card__frame {
  position: relative;
  isolation: isolate;
}

.artwork-card__media {
  position: relative;
  z-index: 1;
  display: block;
  overflow: hidden;
  background: var(--bg-subtle);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xs);
}

.artwork-card__media :deep(.artwork-image) {
  transition: transform 0.7s var(--ease-out);
}

.artwork-card__media:hover :deep(.artwork-image) {
  transform: scale(1.035);
}

.artwork-card__shade {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(10, 14, 20, 0.18),
    transparent 26%,
    transparent 62%,
    rgba(10, 14, 20, 0.46)
  );
  opacity: 0;
  transition: opacity 0.3s var(--ease);
}

.artwork-card__media:hover .artwork-card__shade {
  opacity: 1;
}

.artwork-card__series {
  position: absolute;
  top: 10px;
  left: 10px;
  display: inline-flex;
  gap: 5px;
  align-items: center;
  max-width: calc(100% - 64px);
  padding: 4px 8px;
  overflow: hidden;
  font-size: 0.66rem;
  font-weight: 600;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: rgba(14, 18, 24, 0.48);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: var(--radius-full);
  opacity: 0;
  backdrop-filter: blur(8px);
  transform: translateY(-4px);
  transition:
    opacity 0.25s var(--ease),
    transform 0.25s var(--ease);
}

.artwork-card__series-dot {
  width: 5px;
  height: 5px;
  background: var(--tone);
  border-radius: 50%;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.22);
}

.artwork-card__media:hover .artwork-card__series,
.artwork-card__media:focus-visible .artwork-card__series {
  opacity: 1;
  transform: none;
}

.artwork-card__multi {
  position: absolute;
  top: 10px;
  right: 10px;
  display: inline-flex;
  gap: 3px;
  align-items: center;
  padding: 4px 7px;
  font-size: 0.64rem;
  font-weight: 700;
  color: #fff;
  background: rgba(14, 18, 24, 0.5);
  border-radius: var(--radius-full);
  backdrop-filter: blur(8px);
}

.artwork-card__favorite {
  position: absolute;
  right: 10px;
  bottom: 10px;
  z-index: 6;
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity 0.22s var(--ease),
    transform 0.22s var(--ease);
}

.artwork-card.is-pinned .artwork-card__media {
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--brand) 55%, transparent),
    var(--shadow-sm);
}

.artwork-card__pin {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 6;
  display: grid;
  width: 32px;
  height: 32px;
  color: var(--ink-2);
  background: var(--surface-glass);
  border: 1px solid var(--line);
  border-radius: 50%;
  box-shadow: var(--shadow-xs);
  backdrop-filter: blur(10px);
  place-items: center;
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.artwork-card__pin:hover {
  color: var(--brand-ink);
  border-color: var(--brand);
  transform: translateY(-1px);
}

.artwork-card__pin.is-pinned {
  color: var(--brand-ink);
  background: var(--brand-soft);
  border-color: color-mix(in srgb, var(--brand) 35%, var(--line));
}

.artwork-card__frame:hover .artwork-card__favorite,
.artwork-card__favorite:focus-visible,
.artwork-card__favorite.is-active {
  opacity: 1;
  transform: none;
}

.artwork-card__meta {
  padding: 10px 2px 0;
}

.artwork-card__title {
  display: -webkit-box;
  overflow: hidden;
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--ink);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  transition: color 0.2s var(--ease);
}

.artwork-card__title:hover {
  color: var(--brand-ink);
}

.artwork-card__sub {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}

.artwork-card__author {
  overflow: hidden;
  font-size: 0.76rem;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.2s var(--ease);
}

.artwork-card__author:hover {
  color: var(--brand-ink);
}

.artwork-card__pop {
  display: inline-flex;
  flex: none;
  gap: 3px;
  align-items: center;
  font-size: 0.68rem;
  color: var(--gold);
}

@media (max-width: 760px) {
  .artwork-card {
    padding-bottom: 18px;
  }

  .artwork-card__series {
    top: 8px;
    left: 8px;
    max-width: calc(100% - 42px);
    padding: 3px 7px;
    font-size: 0.6rem;
    opacity: 1;
    transform: none;
  }

  .artwork-card__multi {
    top: 8px;
    right: 8px;
    padding: 3px 6px;
  }

  .artwork-card__favorite {
    right: 8px;
    bottom: 8px;
    opacity: 1;
    transform: none;
  }

  .artwork-card__title {
    font-size: 0.86rem;
  }

  .artwork-card__author {
    font-size: 0.72rem;
  }
}
</style>
