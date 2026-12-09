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
import { seriesMeta } from '@/data/site'
import { formatPopularity } from '@/lib/format'

usePageMeta({
  title: '排行榜',
  description: '按 Pixiv 书签数与收藏标签推算的 Pising 作品热度排行，仅供浏览参考。',
  path: '/ranking',
})

const podium = computed(() => popularArtworks.slice(0, 3))
const rest = computed(() => popularArtworks.slice(3))
const winner = computed(() => podium.value[0])
const runners = computed(() => podium.value.slice(1))
</script>

<template>
  <div class="ranking-page">
    <PageHeader
      eyebrow="Ranking"
      title="热度榜"
      description="有些画被更多人看见。新收录作品优先使用 Pixiv 实际书签数，旧作品则按收藏标签推算；这不代表作品的高低，只记录它们曾经抵达过多少人。"
      :count="String(popularArtworks.length)"
    />

    <div class="container-wide ranking-page__body">
      <div class="podium">
        <article v-if="winner" class="podium__item podium__item--winner">
          <RouterLink
            :to="{ name: 'work', params: { id: winner.id } }"
            class="podium__media podium__media--winner"
            :aria-label="`查看第 1 名《${winner.title}》`"
          >
            <ArtworkImage
              :image="winner.cover"
              :alt="`${winner.title} — ${winner.author}`"
              sizes="(max-width: 700px) 88vw, (max-width: 1000px) 90vw, 58vw"
            />
            <span class="podium__shade" aria-hidden="true"></span>
            <span class="podium__rank">01</span>
            <span class="podium__pop">
              <Flame :size="13" aria-hidden="true" />
              {{ formatPopularity(winner.popularity) }}
            </span>
            <span class="podium__badge">最高热度</span>
          </RouterLink>
          <div class="podium__winner-meta">
            <div class="podium__copy">
              <RouterLink :to="{ name: 'work', params: { id: winner.id } }" class="podium__title">
                {{ winner.title }}
              </RouterLink>
              <RouterLink
                :to="{ name: 'author', params: { name: winner.author } }"
                class="podium__author"
              >
                {{ winner.author }}
              </RouterLink>
              <p class="podium__series">
                <span
                  :style="{ background: seriesMeta(winner.series).tone }"
                  aria-hidden="true"
                ></span>
                {{ winner.series }}
              </p>
            </div>
            <FavoriteButton :artwork-id="winner.id" :title="winner.title" />
          </div>
        </article>

        <div class="podium__runners">
          <article
            v-for="(artwork, index) in runners"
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
                sizes="(max-width: 700px) 40vw, 28vw"
              />
              <span class="podium__shade" aria-hidden="true"></span>
              <span class="podium__rank podium__rank--small">
                {{ String(index + 2).padStart(2, '0') }}
              </span>
            </RouterLink>

            <div class="podium__runner-info">
              <span class="podium__pop podium__pop--inline">
                <Flame :size="13" aria-hidden="true" />
                {{ formatPopularity(artwork.popularity) }}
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

      <div class="ranking-note">
        <Info :size="16" aria-hidden="true" />
        <p>
          热度值优先读取新收录作品在 Pixiv 的实际书签数；其余作品从标签中的「1000收藏」
          「5000users入り」等记录推算，最高取标签中的数值。没有热度数据的作品不会进入榜单。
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
  font-size: clamp(1.05rem, 1.6vw, 1.3rem);
  line-height: 1.3;
  white-space: normal;
  display: -webkit-box;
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

.podium__title--runner {
  margin-top: 8px;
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
}
</style>
