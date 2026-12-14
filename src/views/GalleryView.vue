<script setup lang="ts">
import { ArrowDown, Shuffle } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import ArtworkGrid from '@/components/ArtworkGrid.vue'
import EmptyState from '@/components/EmptyState.vue'
import FilterBar from '@/components/FilterBar.vue'
import PageHeader from '@/components/PageHeader.vue'
import { useFavorites } from '@/composables/useFavorites'
import { usePageMeta } from '@/composables/usePageMeta'
import { useViewMode } from '@/composables/useViewMode'
import { artworks, authors, series, stats, tagOptions } from '@/data/catalog'
import type { GalleryFilters } from '@/data/types'
import { DEFAULT_FILTERS, filtersFromQuery, queryFromFilters } from '@/lib/gallery-query'
import { filterArtworks } from '@/lib/search'
import { pickRandomArtwork } from '@/lib/random'

const PAGE_SIZE = 18

const route = useRoute()
const router = useRouter()
const favorites = useFavorites()
const { view, setView } = useViewMode()

usePageMeta({
  title: '画廊',
  description: `Pising 的全部 ${stats.artworks} 幅插画，按系列、作者、标签浏览，支持搜索与收藏筛选。`,
  path: '/gallery',
})

const filters = ref<GalleryFilters>(filtersFromQuery(route.query))
const visibleCount = ref(PAGE_SIZE)

const filtered = computed(() => filterArtworks(artworks, filters.value, favorites.ids.value))
const visible = computed(() => filtered.value.slice(0, visibleCount.value))
const hasMore = computed(() => visible.value.length < filtered.value.length)
const remaining = computed(() => Math.max(0, filtered.value.length - visible.value.length))

const seriesOptions = computed(() => series.map((item) => ({ name: item.name, count: item.count })))
const authorOptions = computed(() =>
  authors.map((item) => ({ name: item.name, count: item.count })),
)

function syncQuery(value: GalleryFilters): void {
  const query = queryFromFilters(value)
  const current = queryFromFilters(filtersFromQuery(route.query))
  const same =
    JSON.stringify(query) === JSON.stringify(current) &&
    Object.keys(query).length === Object.keys(current).length
  if (!same) void router.replace({ name: 'gallery', query })
}

watch(
  filters,
  (value) => {
    visibleCount.value = PAGE_SIZE
    syncQuery(value)
  },
  { deep: true },
)

watch(
  () => route.fullPath,
  () => {
    if (route.name !== 'gallery') return
    const next = filtersFromQuery(route.query)
    if (JSON.stringify(next) !== JSON.stringify(filters.value)) {
      filters.value = next
    }
  },
)

function loadMore(): void {
  visibleCount.value += PAGE_SIZE
}

function clearAll(): void {
  filters.value = { ...DEFAULT_FILTERS }
}

function randomWork(): void {
  const artwork = pickRandomArtwork()
  void router.push({ name: 'work', params: { id: artwork.id } })
}
</script>

<template>
  <div class="gallery-page">
    <PageHeader
      eyebrow="Gallery"
      title="全部作品"
      :description="`${stats.artworks} 幅插画，${stats.images} 张图像。可以按系列、作者或标签筛选，也可以只是慢慢往下翻。`"
      :count="String(filtered.length)"
    >
      <template #actions>
        <button type="button" class="btn btn--ghost btn--sm" @click="randomWork">
          <Shuffle :size="15" aria-hidden="true" />
          随机一幅
        </button>
      </template>
    </PageHeader>

    <div class="container-wide gallery-page__body">
      <FilterBar
        :filters="filters"
        :series-options="seriesOptions"
        :author-options="authorOptions"
        :tag-options="tagOptions"
        :result-count="filtered.length"
        :total="stats.artworks"
        :view="view"
        :favorites-count="favorites.count.value"
        @update:filters="filters = $event"
        @update:view="setView"
      />

      <div class="gallery-page__content">
        <template v-if="filtered.length > 0">
          <ArtworkGrid :works="visible" :view="view" :query="filters.query" />

          <div v-if="hasMore" class="gallery-page__more">
            <button type="button" class="btn btn--ghost" @click="loadMore">
              再加载 {{ Math.min(PAGE_SIZE, remaining) }} 幅
              <ArrowDown :size="15" aria-hidden="true" />
            </button>
            <span>还有 {{ remaining }} 幅未展示</span>
          </div>
          <p v-else class="gallery-page__end">已经看到最后了 · 共 {{ filtered.length }} 幅</p>
        </template>

        <EmptyState
          v-else
          title="这个筛选下还没有画"
          description="换一个系列或标签，或者清空筛选，重新慢慢逛。"
          mascot="这个筛选下暂时没有画。放宽一点条件，或者让我替你随机抽一幅？"
        >
          <button type="button" class="btn btn--primary" @click="clearAll">清空筛选</button>
          <RouterLink to="/gallery" class="btn btn--ghost">回到全部作品</RouterLink>
        </EmptyState>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gallery-page__body {
  padding-top: 8px;
}

.gallery-page__content {
  padding-top: clamp(24px, 4vw, 40px);
}

.gallery-page__more {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  margin-top: clamp(30px, 5vw, 50px);
}

.gallery-page__more span {
  font-size: 0.7rem;
  color: var(--faint);
}

.gallery-page__end {
  margin-top: clamp(36px, 6vw, 60px);
  font-size: 0.72rem;
  color: var(--faint);
  text-align: center;
}
</style>
