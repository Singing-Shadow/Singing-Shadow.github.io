<script setup lang="ts">
import { ArrowRight } from '@lucide/vue'
import { RouterLink } from 'vue-router'

withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    description?: string
    linkTo?: string
    linkLabel?: string
  }>(),
  { eyebrow: '', description: '', linkTo: '', linkLabel: '查看全部' },
)
</script>

<template>
  <div class="section-heading">
    <div class="section-heading__copy">
      <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
      <h2 class="section-heading__title">{{ title }}</h2>
      <p v-if="description" class="section-heading__description">{{ description }}</p>
    </div>
    <RouterLink v-if="linkTo" :to="linkTo" class="section-heading__link">
      {{ linkLabel }}
      <ArrowRight :size="15" aria-hidden="true" />
    </RouterLink>
    <slot name="aside" />
  </div>
</template>

<style scoped>
.section-heading {
  display: flex;
  gap: 24px;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: clamp(24px, 3.4vw, 40px);
}

.section-heading__copy {
  max-width: 680px;
}

.section-heading__title {
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.8vw, 3rem);
  font-weight: 400;
  letter-spacing: -0.02em;
}

.section-heading__description {
  margin-top: 10px;
  font-size: 0.9rem;
  line-height: 1.75;
  color: var(--muted);
}

.section-heading__link {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  padding-bottom: 4px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
  white-space: nowrap;
  border-bottom: 1px solid var(--line-strong);
  transition:
    color 0.2s var(--ease),
    border-color 0.2s var(--ease);
}

.section-heading__link:hover {
  color: var(--brand-ink);
  border-color: var(--brand);
}

@media (max-width: 640px) {
  .section-heading {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
