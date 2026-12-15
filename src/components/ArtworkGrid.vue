<script setup lang="ts">
import ArtworkCard from '@/components/ArtworkCard.vue'
import ArtworkRow from '@/components/ArtworkRow.vue'
import ArtworkTextTable from '@/components/ArtworkTextTable.vue'
import type { Artwork, ViewMode } from '@/data/types'

withDefaults(
  defineProps<{
    works: Artwork[]
    view?: ViewMode
    query?: string
    ranked?: boolean
    pinnable?: boolean
  }>(),
  { view: 'grid', query: '', ranked: false, pinnable: false },
)
</script>

<template>
  <div v-if="view === 'grid'" class="artwork-grid" :class="{ 'artwork-grid--ranked': ranked }">
    <ArtworkCard
      v-for="artwork in works"
      :key="artwork.id"
      :artwork="artwork"
      :query="query"
      :pinnable="pinnable"
    />
  </div>

  <ArtworkTextTable v-else-if="view === 'text'" :works="works" :query="query" />

  <div v-else class="artwork-list">
    <div class="artwork-list__head" aria-hidden="true">
      <span></span>
      <span>作品</span>
      <span>作者</span>
      <span>系列</span>
      <span>标签</span>
      <span>热度</span>
      <span></span>
    </div>
    <ArtworkRow v-for="artwork in works" :key="artwork.id" :artwork="artwork" :query="query" />
  </div>
</template>

<style scoped>
.artwork-grid {
  columns: 4 230px;
  column-gap: clamp(14px, 1.8vw, 24px);
}

.artwork-grid--ranked {
  columns: 3 280px;
}

.artwork-list {
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.artwork-list__head {
  display: grid;
  grid-template-columns:
    82px minmax(0, 2.2fr) minmax(90px, 0.8fr) minmax(90px, 0.8fr) minmax(0, 1.35fr) 82px
    38px;
  gap: 18px;
  padding: 12px 14px;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--faint);
  background: var(--bg-subtle);
  border-bottom: 1px solid var(--line);
  text-transform: uppercase;
}

@media (max-width: 1080px) {
  .artwork-list__head {
    display: none;
  }
}

@media (max-width: 640px) {
  .artwork-grid {
    columns: 2;
    column-gap: 12px;
  }

  .artwork-grid--ranked {
    columns: 2;
  }
}

@media (min-width: 1800px) {
  .artwork-grid {
    columns: 5 250px;
  }
}
</style>
