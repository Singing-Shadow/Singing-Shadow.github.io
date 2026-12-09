<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import type { Artwork } from '@/data/types'
import { seriesMeta } from '@/data/site'

const props = withDefaults(
  defineProps<{
    artwork: Artwork
    kicker: string
    note: string
    index: number
    variant?: 'feature' | 'side'
  }>(),
  { variant: 'feature' },
)

const workTo = computed(() => ({ name: 'work', params: { id: props.artwork.id } }))
const authorTo = computed(() => ({ name: 'author', params: { name: props.artwork.author } }))
const tone = computed(() => seriesMeta(props.artwork.series).tone)
</script>

<template>
  <article class="spotlight-card" :class="`spotlight-card--${variant}`">
    <RouterLink :to="workTo" class="spotlight-card__media">
      <ArtworkImage
        :image="artwork.cover"
        :alt="`${artwork.title} — ${artwork.author}`"
        :sizes="
          variant === 'feature'
            ? '(max-width: 700px) 88vw, (max-width: 1100px) 90vw, 48vw'
            : '(max-width: 700px) 88vw, (max-width: 1100px) 46vw, 30vw'
        "
      />
      <span class="spotlight-card__shade" aria-hidden="true"></span>
      <span class="spotlight-card__kicker">{{ kicker }}</span>
      <span class="spotlight-card__index">{{ String(index + 1).padStart(2, '0') }}</span>
    </RouterLink>
    <div class="spotlight-card__body">
      <div class="spotlight-card__top">
        <RouterLink :to="workTo" class="spotlight-card__title">{{ artwork.title }}</RouterLink>
        <RouterLink :to="workTo" class="spotlight-card__arrow" aria-label="查看作品">
          <ArrowUpRight :size="17" aria-hidden="true" />
        </RouterLink>
      </div>
      <div class="spotlight-card__meta">
        <RouterLink :to="authorTo">{{ artwork.author }}</RouterLink>
        <span class="spotlight-card__dot" :style="{ background: tone }" aria-hidden="true"></span>
        <span>{{ artwork.series }}</span>
      </div>
      <p class="spotlight-card__note">{{ note }}</p>
    </div>
  </article>
</template>

<style scoped>
.spotlight-card {
  display: flex;
  flex-direction: column;
}

.spotlight-card__media {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.spotlight-card__media :deep(.artwork-image) {
  aspect-ratio: 4 / 5 !important;
  transition: transform 0.8s var(--ease-out);
}

.spotlight-card--side .spotlight-card__media :deep(.artwork-image) {
  aspect-ratio: 4 / 3 !important;
}

.spotlight-card--side .spotlight-card__body {
  padding-top: 12px;
}

.spotlight-card--side .spotlight-card__title {
  font-size: clamp(1.15rem, 1.7vw, 1.35rem);
}

.spotlight-card--side .spotlight-card__note {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.spotlight-card__media:hover :deep(.artwork-image) {
  transform: scale(1.04);
}

.spotlight-card__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(10, 14, 20, 0.32),
    transparent 32%,
    transparent 66%,
    rgba(10, 14, 20, 0.5)
  );
}

.spotlight-card__kicker,
.spotlight-card__index {
  position: absolute;
  top: 14px;
  padding: 4px 9px;
  font-size: 0.62rem;
  font-weight: 650;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.9);
  text-transform: uppercase;
  background: rgba(12, 16, 22, 0.36);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: var(--radius-full);
  backdrop-filter: blur(8px);
}

.spotlight-card__kicker {
  left: 14px;
}

.spotlight-card__index {
  right: 14px;
  font-family: var(--font-display);
  font-size: 0.8rem;
  letter-spacing: 0.04em;
}

.spotlight-card__body {
  padding-top: 16px;
}

.spotlight-card__top {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  justify-content: space-between;
}

.spotlight-card__title {
  font-family: var(--font-display);
  font-size: clamp(1.35rem, 2.3vw, 1.7rem);
  line-height: 1.2;
  color: var(--ink);
  transition: color 0.2s var(--ease);
}

.spotlight-card__title:hover {
  color: var(--brand-ink);
}

.spotlight-card__arrow {
  display: grid;
  flex: none;
  width: 32px;
  height: 32px;
  color: var(--muted);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 50%;
  place-items: center;
  transition:
    color 0.2s var(--ease),
    border-color 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.spotlight-card__arrow:hover {
  color: var(--brand-ink);
  border-color: var(--brand);
  transform: rotate(8deg);
}

.spotlight-card__meta {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 8px;
  font-size: 0.76rem;
  color: var(--muted);
}

.spotlight-card__meta a:hover {
  color: var(--brand-ink);
}

.spotlight-card__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.spotlight-card__note {
  margin-top: 10px;
  font-size: 0.82rem;
  line-height: 1.7;
  color: var(--muted);
}
</style>
