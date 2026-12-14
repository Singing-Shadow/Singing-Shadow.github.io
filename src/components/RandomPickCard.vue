<script setup lang="ts">
import { ArrowRight, Shuffle, Sparkles } from '@lucide/vue'
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import { seriesMeta } from '@/data/site'
import { assetUrl } from '@/lib/asset'
import { dailyArtwork, pickRandomArtwork } from '@/lib/random'

const current = ref(dailyArtwork())
const history = ref<number[]>([current.value.id])
const isDaily = ref(true)

const workTo = computed(() => ({ name: 'work', params: { id: current.value.id } }))
const authorTo = computed(() => ({ name: 'author', params: { name: current.value.author } }))
const tone = computed(() => seriesMeta(current.value.series).tone)

function shuffle(): void {
  const next = pickRandomArtwork(history.value)
  current.value = next
  isDaily.value = false
  history.value = [next.id, ...history.value].slice(0, 5)
}
</script>

<template>
  <aside class="random-pick" aria-labelledby="random-pick-title">
    <div class="random-pick__head">
      <span class="random-pick__avatar" aria-hidden="true">
        <img
          :src="assetUrl('brand/partner-93.webp')"
          alt=""
          width="88"
          height="88"
          loading="lazy"
        />
      </span>
      <div class="random-pick__intro">
        <p class="eyebrow"><Sparkles :size="12" aria-hidden="true" /> VIIM’s pick</p>
        <h2 id="random-pick-title">{{ isDaily ? '今日随机推荐' : '随机推荐' }}</h2>
      </div>
      <button
        type="button"
        class="random-pick__shuffle"
        aria-label="换一张随机推荐"
        title="换一张"
        @click="shuffle"
      >
        <Shuffle :size="16" aria-hidden="true" />
      </button>
    </div>

    <p class="random-pick__note">
      让 VIIM 从馆藏里抽一幅。高收藏与高赞的作品会更容易被抽到，但每一幅都有机会。
    </p>

    <RouterLink :to="workTo" class="random-pick__media" :aria-label="`查看《${current.title}》`">
      <ArtworkImage
        :image="current.cover"
        :alt="`${current.title} — ${current.author}`"
        sizes="(max-width: 900px) 88vw, 420px"
        fit="cover"
      />
    </RouterLink>

    <div class="random-pick__meta" aria-live="polite">
      <span class="random-pick__series">
        <span :style="{ background: tone }" aria-hidden="true"></span>
        {{ current.series }}
      </span>
      <RouterLink :to="workTo" class="random-pick__title">{{ current.title }}</RouterLink>
      <RouterLink :to="authorTo" class="random-pick__author">{{ current.author }}</RouterLink>
    </div>

    <div class="random-pick__actions">
      <button type="button" class="btn btn--soft btn--sm" @click="shuffle">
        <Shuffle :size="14" aria-hidden="true" />
        换一张
      </button>
      <RouterLink :to="workTo" class="random-pick__link">
        看这幅
        <ArrowRight :size="14" aria-hidden="true" />
      </RouterLink>
    </div>

    <RouterLink to="/about#mascot" class="random-pick__about">
      为什么是 VIIM？
      <ArrowRight :size="12" aria-hidden="true" />
    </RouterLink>
  </aside>
</template>

<style scoped>
.random-pick {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 20px;
  background:
    radial-gradient(circle at 88% 0%, var(--brand-softer), transparent 48%), var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.random-pick__head {
  display: flex;
  gap: 10px;
  align-items: center;
}

.random-pick__avatar {
  flex: none;
  width: 44px;
  height: 44px;
  overflow: hidden;
  background: var(--brand-softer);
  border: 1px solid color-mix(in srgb, var(--brand) 20%, var(--line));
  border-radius: 50%;
}

.random-pick__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.random-pick__intro {
  min-width: 0;
}

.random-pick__intro .eyebrow {
  font-size: 0.56rem;
}

.random-pick__intro h2 {
  margin-top: 2px;
  font-family: var(--font-display);
  font-size: 1.22rem;
  font-weight: 600;
  line-height: 1.25;
}

.random-pick__shuffle {
  display: grid;
  flex: none;
  width: 34px;
  height: 34px;
  margin-left: auto;
  color: var(--brand-ink);
  background: var(--brand-soft);
  border: 1px solid color-mix(in srgb, var(--brand) 18%, var(--line));
  border-radius: 50%;
  place-items: center;
  transition:
    transform 0.3s var(--ease),
    background-color 0.2s var(--ease);
}

.random-pick__shuffle:hover {
  background: var(--brand-softer);
  transform: rotate(-18deg);
}

.random-pick__note {
  margin-top: 10px;
  font-size: 0.72rem;
  line-height: 1.65;
  color: var(--muted);
}

.random-pick__media {
  display: block;
  overflow: hidden;
  margin-top: 12px;
  background: var(--bg-subtle);
  border-radius: var(--radius-md);
}

.random-pick__media :deep(.artwork-image) {
  aspect-ratio: 4 / 3 !important;
  transition: transform 0.7s var(--ease-out);
}

.random-pick__media:hover :deep(.artwork-image) {
  transform: scale(1.035);
}

.random-pick__meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin-top: 12px;
}

.random-pick__series {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  font-size: 0.64rem;
  color: var(--faint);
}

.random-pick__series span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.random-pick__title {
  margin-top: 3px;
  overflow: hidden;
  font-family: var(--font-display);
  font-size: 1.28rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.random-pick__title:hover {
  color: var(--brand-ink);
}

.random-pick__author {
  margin-top: 2px;
  font-size: 0.72rem;
  color: var(--muted);
}

.random-pick__author:hover {
  color: var(--brand-ink);
}

.random-pick__actions {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
}

.random-pick__link {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--brand-ink);
}

.random-pick__link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.random-pick__about {
  display: inline-flex;
  gap: 3px;
  align-items: center;
  align-self: flex-start;
  margin-top: 10px;
  font-size: 0.64rem;
  color: var(--faint);
}

.random-pick__about:hover {
  color: var(--brand-ink);
}
</style>
