<script setup lang="ts">
import { ArrowLeft, Search, Shuffle } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import { usePageMeta } from '@/composables/usePageMeta'
import { useSearchPalette } from '@/composables/useSearchPalette'
import { pickRandomArtwork } from '@/lib/random'

const router = useRouter()
const search = useSearchPalette()

usePageMeta({
  title: '页面不存在',
  description: '这一页似乎被风吹走了。',
  noindex: true,
})

const artwork = pickRandomArtwork()
const workTo = computed(() => ({ name: 'work', params: { id: artwork.id } }))

function randomWork(): void {
  const next = pickRandomArtwork(artwork.id)
  void router.push({ name: 'work', params: { id: next.id } })
}
</script>

<template>
  <div class="not-found">
    <div class="container-wide not-found__inner">
      <div class="not-found__copy">
        <p class="eyebrow">404 · Lost page</p>
        <h1>这一页<br /><em>被风吹走了。</em></h1>
        <p class="lede">你访问的地址不存在，或者作品已经被重新整理。别急，画廊里还有很多画。</p>
        <div class="not-found__actions">
          <RouterLink to="/" class="btn btn--primary">
            <ArrowLeft :size="16" aria-hidden="true" />
            回到首页
          </RouterLink>
          <button type="button" class="btn btn--ghost" @click="search.open()">
            <Search :size="16" aria-hidden="true" />
            搜索作品
          </button>
          <button type="button" class="btn btn--ghost" @click="randomWork">
            <Shuffle :size="16" aria-hidden="true" />
            随机一幅
          </button>
        </div>
        <p class="not-found__hint">
          也可以从 <RouterLink to="/gallery">全部作品</RouterLink> 或
          <RouterLink to="/ranking">热度榜</RouterLink> 重新开始。
        </p>
      </div>

      <RouterLink :to="workTo" class="not-found__art" aria-label="随机看一幅作品">
        <ArtworkImage
          :image="artwork.cover"
          :alt="`${artwork.title} — ${artwork.author}`"
          sizes="(max-width: 900px) 80vw, 40vw"
        />
        <span class="not-found__art-meta">
          <strong>{{ artwork.title }}</strong>
          <span>{{ artwork.author }}</span>
        </span>
      </RouterLink>
    </div>

    <p class="not-found__big" aria-hidden="true">404</p>
  </div>
</template>

<style scoped>
.not-found {
  position: relative;
  min-height: 72vh;
  padding: clamp(48px, 8vw, 100px) 0;
  overflow: hidden;
}

.not-found__inner {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(260px, 0.6fr);
  gap: clamp(36px, 7vw, 90px);
  align-items: center;
}

.not-found__copy h1 {
  margin-top: 16px;
  font-family: var(--font-display);
  font-size: clamp(3rem, 7vw, 5.6rem);
  font-weight: 400;
  line-height: 0.98;
  letter-spacing: -0.03em;
}

.not-found__copy h1 em {
  color: var(--brand-ink);
  font-style: italic;
}

.not-found__copy .lede {
  margin-top: 20px;
}

.not-found__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 28px;
}

.not-found__hint {
  margin-top: 20px;
  font-size: 0.76rem;
  color: var(--faint);
}

.not-found__hint a {
  color: var(--brand-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.not-found__art {
  position: relative;
  display: block;
  width: min(100%, 360px);
  justify-self: end;
  padding: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 6px;
  box-shadow: var(--shadow-lg);
  transform: rotate(2deg);
  transition: transform 0.5s var(--ease-out);
}

.not-found__art:hover {
  transform: rotate(0) translateY(-4px);
}

.not-found__art :deep(.artwork-image) {
  aspect-ratio: 4 / 5 !important;
}

.not-found__art-meta {
  display: flex;
  flex-direction: column;
  padding: 10px 4px 4px;
}

.not-found__art-meta strong {
  overflow: hidden;
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.not-found__art-meta span {
  font-size: 0.68rem;
  color: var(--muted);
}

.not-found__big {
  position: absolute;
  right: -0.04em;
  bottom: -0.22em;
  z-index: 0;
  font-family: var(--font-display);
  font-size: clamp(12rem, 30vw, 34rem);
  font-style: italic;
  line-height: 0.8;
  color: var(--line);
  pointer-events: none;
  opacity: 0.55;
  user-select: none;
}

@media (max-width: 900px) {
  .not-found__inner {
    grid-template-columns: 1fr;
  }

  .not-found__art {
    display: none;
  }
}
</style>
