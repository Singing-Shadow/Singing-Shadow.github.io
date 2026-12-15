<script setup lang="ts">
import { ArrowLeft, Search, Shuffle, X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import ArtworkTextTable from '@/components/ArtworkTextTable.vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
import { usePageMeta } from '@/composables/usePageMeta'
import { artworks } from '@/data/catalog'
import type { SortMode } from '@/data/types'
import { SORT_LABELS } from '@/lib/gallery-query'
import { pickRandomArtwork } from '@/lib/random'
import { searchArtworks, sortArtworks } from '@/lib/search'

const router = useRouter()
const query = ref('')
const sort = ref<SortMode>('latest')
const searchInput = ref<HTMLInputElement | null>(null)

usePageMeta({
  title: '文本总目录',
  description: '不加载图片的纯文本总列表，适合网络不便时查找 Pising 的作品、作者与系列。',
  path: '/catalog',
})

const results = computed(() => {
  const hits = searchArtworks(artworks, query.value.trim())
  return sortArtworks(
    hits.map((hit) => hit.artwork),
    sort.value,
  )
})

function clearQuery(): void {
  query.value = ''
  searchInput.value?.focus()
}

function randomWork(): void {
  const artwork = pickRandomArtwork()
  void router.push({ name: 'work', params: { id: artwork.id } })
}

function onKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null
  const typing =
    target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable
  if (event.key === '/' && !typing) {
    event.preventDefault()
    searchInput.value?.focus()
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="catalog-page">
    <PageHeader
      eyebrow="Text catalogue"
      title="文本总目录"
      description="不加载任何图片的纯文本总表。网络不好、只想找名字或快速检索作者与标签时，从这里翻最快。"
      :count="String(results.length)"
    >
      <template #actions>
        <RouterLink to="/gallery" class="btn btn--ghost btn--sm">
          <ArrowLeft :size="15" aria-hidden="true" />
          回到画廊
        </RouterLink>
        <button type="button" class="btn btn--soft btn--sm" @click="randomWork">
          <Shuffle :size="15" aria-hidden="true" />
          去画廊随机
        </button>
      </template>
    </PageHeader>

    <div class="container-wide catalog-page__body">
      <div class="catalog-toolbar">
        <label class="catalog-search">
          <span class="sr-only">在文本总目录中搜索</span>
          <Search :size="17" aria-hidden="true" />
          <input
            ref="searchInput"
            v-model="query"
            type="search"
            placeholder="搜索标题、作者、系列或标签…"
            autocomplete="off"
            spellcheck="false"
          />
          <button v-if="query" type="button" aria-label="清空搜索" @click="clearQuery">
            <X :size="14" aria-hidden="true" />
          </button>
        </label>

        <label class="select-wrap">
          <span class="sr-only">排序方式</span>
          <select v-model="sort" class="select">
            <option v-for="(label, value) in SORT_LABELS" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </label>
      </div>

      <ArtworkTextTable v-if="results.length > 0" :works="results" :query="query" />

      <EmptyState
        v-else
        title="没有匹配的作品"
        description="换一个更短的词，或者清空搜索查看全部文本条目。"
        mascot="这个关键词太严格了。换短一点试试，或者让我带你回画廊看图？"
      >
        <button type="button" class="btn btn--primary" @click="clearQuery">清空搜索</button>
        <RouterLink to="/gallery" class="btn btn--ghost">回到画廊</RouterLink>
      </EmptyState>

      <p class="catalog-page__note">
        本页不请求任何图片资源。收藏与点赞为 Pixiv 实际数据，旧作品缺失时显示 “—”。
      </p>
    </div>
  </div>
</template>

<style scoped>
.catalog-page__body {
  padding-top: 8px;
  padding-bottom: 76px;
}

.catalog-toolbar .select {
  height: 40px;
  padding: 0 34px 0 14px;
  font-size: 0.78rem;
  color: var(--ink-2);
  background-color: var(--bg-subtle);
  border-color: transparent;
  border-radius: var(--radius-full);
}

.catalog-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  margin-bottom: 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}

.catalog-search {
  display: flex;
  flex: 1 1 340px;
  gap: 8px;
  align-items: center;
  min-width: 0;
  height: 40px;
  padding: 0 12px;
  color: var(--muted);
  background: var(--bg-subtle);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  transition:
    border-color 0.2s var(--ease),
    background-color 0.2s var(--ease);
}

.catalog-search:focus-within {
  background: var(--surface);
  border-color: var(--brand);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 14%, transparent);
}

.catalog-search input {
  flex: 1;
  min-width: 0;
  height: 100%;
  font-size: 0.84rem;
  background: transparent;
  border: 0;
  outline: 0;
}

.catalog-search input::-webkit-search-cancel-button {
  display: none;
}

.catalog-search button {
  display: grid;
  flex: none;
  width: 26px;
  height: 26px;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
}

.catalog-search button:hover {
  color: var(--ink);
  background: var(--bg-deep);
}

.catalog-page__note {
  margin-top: 14px;
  font-size: 0.68rem;
  line-height: 1.7;
  color: var(--faint);
  text-align: center;
}
</style>
