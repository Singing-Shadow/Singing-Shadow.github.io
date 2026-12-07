<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import { artworksById } from '@/data/catalog'
import { seriesMeta } from '@/data/site'
import type { SeriesSummary } from '@/data/types'

const props = defineProps<{ item: SeriesSummary }>()

const artwork = computed(() => artworksById.get(props.item.coverId))
const meta = computed(() => seriesMeta(props.item.name))
const to = computed(() => ({ name: 'series', params: { name: props.item.name } }))
</script>

<template>
  <RouterLink v-if="artwork" :to="to" class="series-card">
    <ArtworkImage
      :image="artwork.cover"
      :alt="`${item.name} 系列封面`"
      sizes="(max-width: 640px) 44vw, (max-width: 1100px) 30vw, 20vw"
    />
    <span class="series-card__shade" aria-hidden="true"></span>
    <span class="series-card__top">
      <span class="series-card__count">{{ item.count }} 幅</span>
      <ArrowUpRight :size="15" aria-hidden="true" />
    </span>
    <span class="series-card__body">
      <span class="series-card__name">{{ item.name }}</span>
      <span class="series-card__note">{{ meta.description }}</span>
    </span>
  </RouterLink>
</template>

<style scoped>
.series-card {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xs);
}

.series-card :deep(.artwork-image) {
  aspect-ratio: 4 / 5 !important;
  transition: transform 0.7s var(--ease-out);
}

.series-card:hover :deep(.artwork-image) {
  transform: scale(1.045);
}

.series-card__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(10, 14, 20, 0.18),
    transparent 32%,
    transparent 50%,
    rgba(10, 14, 20, 0.85)
  );
}

.series-card__top {
  position: absolute;
  top: 10px;
  right: 10px;
  left: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgba(255, 255, 255, 0.8);
}

.series-card__count {
  padding: 3px 8px;
  font-size: 0.62rem;
  font-weight: 650;
  background: rgba(12, 16, 22, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: var(--radius-full);
  backdrop-filter: blur(8px);
}

.series-card__body {
  position: absolute;
  right: 14px;
  bottom: 14px;
  left: 14px;
  display: flex;
  flex-direction: column;
  color: #fff;
}

.series-card__name {
  font-family: var(--font-display);
  font-size: clamp(1.2rem, 2vw, 1.45rem);
  line-height: 1.15;
}

.series-card__note {
  margin-top: 4px;
  overflow: hidden;
  font-size: 0.7rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.72);
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity 0.25s var(--ease),
    transform 0.25s var(--ease);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.series-card:hover .series-card__note,
.series-card:focus-visible .series-card__note {
  opacity: 1;
  transform: none;
}

@media (max-width: 760px) {
  .series-card__note {
    display: none;
  }
}
</style>
