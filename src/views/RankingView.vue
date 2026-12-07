<script setup lang="ts">
import { Flame, Info } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import ArtworkRow from '@/components/ArtworkRow.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import PageHeader from '@/components/PageHeader.vue'
import { usePageMeta } from '@/composables/usePageMeta'
import { popularArtworks } from '@/data/catalog'
import { formatPopularity } from '@/lib/format'

usePageMeta({
  title: '排行榜',
  description: '按 Pixiv 收藏标签推算的 Pising 作品热度排行，仅供浏览参考。',
  path: '/ranking',
})

const podium = computed(() => popularArtworks.slice(0, 3))
const rest = computed(() => popularArtworks.slice(3))
</script>

<template>
  <div class="ranking-page">
    <PageHeader
      eyebrow="Ranking"
      title="热度榜"
      description="有些画被更多人看见。下面的顺序来自 Pixiv 收藏标签的推算，不代表作品的高低，只记录它们曾经抵达过多少人。"
      :count="String(popularArtworks.length)"
    />

    <div class="container-wide ranking-page__body">
      <div class="podium">
        <article v-for="(artwork, index) in podium" :key="artwork.id" class="podium__item">
          <RouterLink
            :to="{ name: 'work', params: { id: artwork.id } }"
            class="podium__media"
            :aria-label="`查看第 ${index + 1} 名《${artwork.title}》`"
          >
            <ArtworkImage
              :image="artwork.cover"
              :alt="`${artwork.title} — ${artwork.author}`"
              sizes="(max-width: 700px) 88vw, 31vw"
            />
            <span class="podium__shade" aria-hidden="true"></span>
            <span class="podium__rank">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="podium__pop">
              <Flame :size="13" aria-hidden="true" />
              {{ formatPopularity(artwork.popularity) }}
            </span>
          </RouterLink>
          <div class="podium__meta">
            <div>
              <RouterLink :to="{ name: 'work', params: { id: artwork.id } }" class="podium__title">
                {{ artwork.title }}
              </RouterLink>
              <RouterLink
                :to="{ name: 'author', params: { name: artwork.author } }"
                class="podium__author"
              >
                {{ artwork.author }}
              </RouterLink>
            </div>
            <FavoriteButton :artwork-id="artwork.id" :title="artwork.title" small />
          </div>
        </article>
      </div>

      <div class="ranking-note">
        <Info :size="16" aria-hidden="true" />
        <p>
          热度值提取自作品标签中的「1000收藏」「5000users入り」等记录，最高取标签中的数值。
          同一作品可能有多个收藏里程碑标签。没有相关标签的作品不会进入榜单。
        </p>
      </div>

      <div class="ranking-list">
        <ArtworkRow
          v-for="(artwork, index) in rest"
          :key="artwork.id"
          :artwork="artwork"
          :rank="index + 4"
          :show-tags="false"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.ranking-page__body {
  padding-top: 8px;
}

.podium {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(14px, 2.4vw, 28px);
  align-items: start;
}

.podium__item:nth-child(1) {
  grid-column: span 1;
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

.podium__item:nth-child(1) .podium__media :deep(.artwork-image) {
  aspect-ratio: 4 / 5.3 !important;
}

.podium__item:nth-child(2) .podium__media :deep(.artwork-image),
.podium__item:nth-child(3) .podium__media :deep(.artwork-image) {
  aspect-ratio: 16 / 10 !important;
}

.podium__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(10, 14, 20, 0.28),
    transparent 34%,
    transparent 58%,
    rgba(10, 14, 20, 0.56)
  );
}

.podium__rank {
  position: absolute;
  top: 14px;
  left: 16px;
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 5vw, 4rem);
  font-style: italic;
  line-height: 1;
  color: rgba(255, 255, 255, 0.92);
  text-shadow: 0 4px 18px rgba(0, 0, 0, 0.24);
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

.podium__meta {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
  padding-top: 12px;
}

.podium__title {
  display: block;
  overflow: hidden;
  font-family: var(--font-display);
  font-size: clamp(1.2rem, 2vw, 1.5rem);
  line-height: 1.2;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.podium__title:hover {
  color: var(--brand-ink);
}

.podium__author {
  display: block;
  margin-top: 3px;
  font-size: 0.72rem;
  color: var(--muted);
}

.podium__author:hover {
  color: var(--brand-ink);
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

.ranking-list {
  margin-top: clamp(20px, 3vw, 32px);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

@media (max-width: 900px) {
  .podium {
    grid-template-columns: 1fr 1fr;
  }

  .podium__item:nth-child(1) {
    grid-row: auto;
    grid-column: span 2;
    width: min(100%, 420px);
    margin-inline: auto;
  }

  .podium__item:nth-child(1) .podium__media :deep(.artwork-image) {
    aspect-ratio: 4 / 5 !important;
  }
}

@media (max-width: 600px) {
  .podium {
    grid-template-columns: 1fr;
  }

  .podium__item:nth-child(1) {
    grid-column: auto;
  }

  .podium__item .podium__media :deep(.artwork-image) {
    aspect-ratio: 4 / 3 !important;
  }
}
</style>
