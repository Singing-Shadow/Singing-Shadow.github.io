<script setup lang="ts">
import { computed, ref } from 'vue'

import type { ArtworkImage as ArtworkImageType } from '@/data/types'
import { assetUrl, srcset } from '@/lib/asset'

const props = withDefaults(
  defineProps<{
    image: ArtworkImageType
    alt: string
    sizes?: string
    eager?: boolean
    fit?: 'cover' | 'contain'
  }>(),
  {
    sizes: '(max-width: 640px) 92vw, (max-width: 1200px) 50vw, 800px',
    eager: false,
    fit: 'cover',
  },
)

const loaded = ref(false)
const failed = ref(false)

const sources = computed(() => srcset(props.image.sources))
const fallback = computed(() => assetUrl(props.image.src))
const ratio = computed(() => `${props.image.width} / ${props.image.height}`)
</script>

<template>
  <span
    class="artwork-image"
    :class="[`artwork-image--${fit}`, { 'is-loaded': loaded, 'is-failed': failed }]"
    :style="{ '--media-color': image.color, aspectRatio: ratio }"
  >
    <img
      v-if="!loaded && !failed"
      class="artwork-image__placeholder"
      :src="image.lqip"
      alt=""
      aria-hidden="true"
      decoding="async"
    />
    <img
      v-if="!failed"
      class="artwork-image__img"
      :src="fallback"
      :srcset="sources"
      :sizes="sizes"
      :alt="alt"
      :width="image.width"
      :height="image.height"
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="eager ? 'high' : 'auto'"
      decoding="async"
      @load="loaded = true"
      @error="failed = true"
    />
    <span v-else class="artwork-image__error" role="img" :aria-label="`${alt}（图片加载失败）`">
      <span aria-hidden="true">✦</span>
    </span>
  </span>
</template>

<style scoped>
.artwork-image {
  position: relative;
  display: block;
  width: 100%;
  overflow: hidden;
  background: var(--media-color, var(--bg-subtle));
}

.artwork-image__placeholder,
.artwork-image__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.artwork-image__placeholder {
  filter: blur(16px);
  transform: scale(1.08);
  object-fit: cover;
  transition: opacity 0.4s var(--ease);
}

.artwork-image__img {
  opacity: 0;
  object-fit: cover;
  transition: opacity 0.5s var(--ease);
}

.artwork-image--contain .artwork-image__img,
.artwork-image--contain .artwork-image__placeholder {
  object-fit: contain;
}

.is-loaded .artwork-image__img {
  opacity: 1;
}

.is-loaded .artwork-image__placeholder {
  opacity: 0;
}

.artwork-image__error {
  position: absolute;
  inset: 0;
  display: grid;
  font-size: 1.5rem;
  color: var(--faint);
  background: var(--bg-subtle);
  place-items: center;
}
</style>
