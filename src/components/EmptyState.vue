<script setup lang="ts">
import { ImageOff } from '@lucide/vue'

withDefaults(
  defineProps<{
    title: string
    description?: string
    icon?: 'empty' | 'search'
  }>(),
  { description: '', icon: 'empty' },
)
</script>

<template>
  <div class="empty-state">
    <div class="empty-state__icon" aria-hidden="true">
      <ImageOff :size="26" :stroke-width="1.6" />
    </div>
    <h2 class="empty-state__title">{{ title }}</h2>
    <p v-if="description" class="empty-state__description">{{ description }}</p>
    <div class="empty-state__actions">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: clamp(48px, 9vw, 110px) 24px;
  text-align: center;
  background:
    radial-gradient(circle at 50% 0%, var(--brand-softer), transparent 62%), var(--surface);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-xl);
}

.empty-state__icon {
  display: grid;
  width: 54px;
  height: 54px;
  margin-bottom: 18px;
  color: var(--faint);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: 50%;
  place-items: center;
}

.empty-state__title {
  font-family: var(--font-display);
  font-size: clamp(1.7rem, 3vw, 2.2rem);
  font-weight: 600;
}

.empty-state__description {
  max-width: 42ch;
  margin-top: 10px;
  font-size: 0.88rem;
  line-height: 1.75;
  color: var(--muted);
}

.empty-state__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  margin-top: 24px;
}
</style>
