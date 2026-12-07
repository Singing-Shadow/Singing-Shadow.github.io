<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { assetUrl } from '@/lib/asset'

withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg'
    muted?: boolean
  }>(),
  { size: 'md', muted: false },
)
</script>

<template>
  <RouterLink
    to="/"
    class="brand"
    :class="[`brand--${size}`, { 'brand--muted': muted }]"
    aria-label="Pising 首页"
  >
    <span class="brand__mark">
      <img :src="assetUrl('brand/ikou.png')" alt="" width="32" height="32" />
    </span>
    <span class="brand__text">
      <span class="brand__name">Pising</span>
      <span class="brand__dot" aria-hidden="true">·</span>
      <span class="brand__cn">私选</span>
    </span>
  </RouterLink>
</template>

<style scoped>
.brand {
  display: inline-flex;
  gap: 10px;
  align-items: center;
  color: var(--ink);
}

.brand__mark {
  display: grid;
  width: 34px;
  height: 34px;
  overflow: hidden;
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: 50%;
  place-items: center;
  transition: transform 0.3s var(--ease);
}

.brand:hover .brand__mark {
  transform: rotate(-8deg) scale(1.04);
}

.brand__mark img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  image-rendering: auto;
}

.brand__text {
  display: inline-flex;
  gap: 6px;
  align-items: baseline;
  white-space: nowrap;
}

.brand__name {
  font-family: var(--font-display);
  font-size: 1.62rem;
  font-style: italic;
  line-height: 1;
  letter-spacing: -0.02em;
}

.brand__dot {
  color: var(--rose);
  font-weight: 700;
}

.brand__cn {
  font-size: 0.68rem;
  font-weight: 650;
  letter-spacing: 0.12em;
  color: var(--muted);
}

.brand--sm .brand__mark {
  width: 28px;
  height: 28px;
}

.brand--sm .brand__name {
  font-size: 1.3rem;
}

.brand--lg .brand__mark {
  width: 44px;
  height: 44px;
}

.brand--lg .brand__name {
  font-size: 2rem;
}

.brand--muted .brand__cn {
  color: var(--faint);
}

@media (max-width: 480px) {
  .brand__cn,
  .brand__dot {
    display: none;
  }
}
</style>
