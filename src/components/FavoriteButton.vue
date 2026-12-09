<script setup lang="ts">
import { Heart } from '@lucide/vue'
import { computed } from 'vue'

import { useFavorites } from '@/composables/useFavorites'
import { pushToast } from '@/composables/useToast'

const props = withDefaults(
  defineProps<{
    artworkId: number
    title: string
    small?: boolean
    label?: boolean
  }>(),
  {
    small: false,
    label: false,
  },
)

const favorites = useFavorites()
const active = computed(() => favorites.isFavorite(props.artworkId))

function toggle(): void {
  const added = favorites.toggle(props.artworkId)
  pushToast(added ? `已收藏《${props.title}》` : `已取消收藏《${props.title}》`, {
    tone: added ? 'rose' : 'default',
  })
}
</script>

<template>
  <button
    type="button"
    class="favorite-button"
    :class="{
      'is-active': active,
      'favorite-button--small': small,
      'favorite-button--label': label,
    }"
    :aria-pressed="active"
    :aria-label="active ? `取消收藏《${title}》` : `收藏《${title}》`"
    :title="active ? '取消收藏' : '收藏'"
    data-testid="favorite-button"
    @click.stop.prevent="toggle"
  >
    <Heart :size="small ? 16 : 18" :stroke-width="2" :fill="active ? 'currentColor' : 'none'" />
    <span v-if="label" class="favorite-button__text">{{ active ? '已收藏' : '收藏' }}</span>
  </button>
</template>

<style scoped>
.favorite-button {
  position: relative;
  z-index: 2;
  display: inline-flex;
  gap: 7px;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  color: var(--ink-2);
  background: var(--surface-glass);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-xs);
  backdrop-filter: blur(10px);
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease),
    transform 0.2s var(--ease),
    border-color 0.2s var(--ease);
}

.favorite-button:hover {
  color: var(--rose);
  border-color: color-mix(in srgb, var(--rose) 36%, var(--line));
  transform: scale(1.04);
}

.favorite-button:active {
  transform: scale(0.94);
}

.favorite-button.is-active {
  color: var(--rose);
  background: var(--rose-soft);
  border-color: color-mix(in srgb, var(--rose) 38%, var(--line));
}

.favorite-button--small {
  width: 34px;
  height: 34px;
}

.favorite-button--label {
  width: auto;
  height: 44px;
  padding: 0 16px;
  font-size: 0.86rem;
  font-weight: 600;
  border-radius: var(--radius-full);
}

.favorite-button__text {
  line-height: 1;
}

@keyframes heart-pop {
  0% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.28);
  }
  100% {
    transform: scale(1);
  }
}

.favorite-button.is-active :deep(svg) {
  animation: heart-pop 0.35s var(--ease);
}
</style>
