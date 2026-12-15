<script setup lang="ts">
import { assetUrl } from '@/lib/asset'

withDefaults(
  defineProps<{
    message: string
    compact?: boolean
  }>(),
  { compact: false },
)
</script>

<template>
  <div class="mascot-bubble" :class="{ 'mascot-bubble--compact': compact }">
    <span class="mascot-bubble__avatar" aria-hidden="true">
      <img :src="assetUrl('brand/partner-93.webp')" alt="" width="96" height="96" loading="lazy" />
    </span>
    <div class="mascot-bubble__body">
      <span class="mascot-bubble__name">VIIM</span>
      <p class="mascot-bubble__text">{{ message }}</p>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.mascot-bubble {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  text-align: left;
}

.mascot-bubble__avatar {
  flex: none;
  width: 52px;
  height: 52px;
  overflow: hidden;
  background: var(--brand-softer);
  border: 1px solid color-mix(in srgb, var(--brand) 20%, var(--line));
  border-radius: 50%;
  box-shadow: var(--shadow-sm);
}

.mascot-bubble__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.mascot-bubble__body {
  position: relative;
  min-width: 0;
  padding: 10px 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 4px 14px 14px 14px;
  box-shadow: var(--shadow-xs);
}

.mascot-bubble__name {
  display: block;
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--brand-ink);
  text-transform: uppercase;
}

.mascot-bubble__text {
  margin-top: 2px;
  font-size: 0.78rem;
  line-height: 1.65;
  color: var(--ink-2);
}

.mascot-bubble--compact .mascot-bubble__avatar {
  width: 38px;
  height: 38px;
}

.mascot-bubble--compact .mascot-bubble__body {
  padding: 7px 10px;
}

.mascot-bubble--compact .mascot-bubble__text {
  font-size: 0.72rem;
}
</style>
