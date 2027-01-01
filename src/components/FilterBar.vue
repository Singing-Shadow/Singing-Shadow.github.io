<script setup lang="ts">
import { Heart, LayoutGrid, List, RotateCcw, Search, Text, X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import type { GalleryFilters, ViewMode } from '@/data/types'
import { DEFAULT_FILTERS, SORT_LABELS } from '@/lib/gallery-query'

const props = defineProps<{
  filters: GalleryFilters
  seriesOptions: { name: string; count: number }[]
  authorOptions: { name: string; count: number }[]
  tagOptions: { name: string; count: number }[]
  resultCount: number
  total: number
  view: ViewMode
  favoritesCount: number
}>()

const emit = defineEmits<{
  'update:filters': [value: GalleryFilters]
  'update:view': [value: ViewMode]
}>()

const searchInput = ref<HTMLInputElement | null>(null)

function patch(partial: Partial<GalleryFilters>): void {
  emit('update:filters', { ...props.filters, ...partial })
}

const queryModel = computed({
  get: () => props.filters.query,
  set: (value: string) => patch({ query: value }),
})

const authorModel = computed({
  get: () => props.filters.author,
  set: (value: string) => patch({ author: value }),
})

const tagModel = computed({
  get: () => props.filters.tag,
  set: (value: string) => patch({ tag: value }),
})

const sortModel = computed({
  get: () => props.filters.sort,
  set: (value: GalleryFilters['sort']) => patch({ sort: value }),
})

const visibleTags = computed(() => {
  const list = props.tagOptions.slice(0, 30)
  if (props.filters.tag && !list.some((tag) => tag.name === props.filters.tag)) {
    const current = props.tagOptions.find((tag) => tag.name === props.filters.tag)
    if (current) list.unshift(current)
  }
  return list
})

const activeFilters = computed(() => {
  const items: { key: keyof GalleryFilters; label: string }[] = []
  if (props.filters.query.trim())
    items.push({ key: 'query', label: `搜索「${props.filters.query.trim()}」` })
  if (props.filters.series) items.push({ key: 'series', label: `系列：${props.filters.series}` })
  if (props.filters.author) items.push({ key: 'author', label: `作者：${props.filters.author}` })
  if (props.filters.tag) items.push({ key: 'tag', label: `标签：#${props.filters.tag}` })
  if (props.filters.favoritesOnly) items.push({ key: 'favoritesOnly', label: '只看收藏' })
  return items
})

function clearFilter(key: keyof GalleryFilters): void {
  switch (key) {
    case 'query':
      patch({ query: '' })
      break
    case 'series':
      patch({ series: '' })
      break
    case 'author':
      patch({ author: '' })
      break
    case 'tag':
      patch({ tag: '' })
      break
    case 'favoritesOnly':
      patch({ favoritesOnly: false })
      break
    case 'sort':
      patch({ sort: 'latest' })
      break
  }
}

function clearAll(): void {
  emit('update:filters', { ...DEFAULT_FILTERS })
}

function onSearchKeydown(): void {
  // no-op; kept for future IME shortcut handling
}

function onGlobalKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null
  const typing =
    target?.tagName === 'INPUT' ||
    target?.tagName === 'TEXTAREA' ||
    target?.tagName === 'SELECT' ||
    target?.isContentEditable
  if (event.key === '/' && !typing) {
    event.preventDefault()
    searchInput.value?.focus()
  }
}

onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onGlobalKeydown))
</script>

<template>
  <section class="filter-bar" aria-label="筛选作品">
    <div class="filter-bar__top">
      <label class="filter-search">
        <span class="sr-only">搜索作品</span>
        <Search :size="17" class="filter-search__icon" aria-hidden="true" />
        <input
          ref="searchInput"
          v-model="queryModel"
          type="search"
          class="filter-search__input"
          placeholder="搜索标题、作者、标签…"
          autocomplete="off"
          spellcheck="false"
          @keydown="onSearchKeydown"
        />
        <button
          v-if="filters.query"
          type="button"
          class="filter-search__clear"
          aria-label="清空搜索"
          @click="patch({ query: '' })"
        >
          <X :size="14" aria-hidden="true" />
        </button>
        <kbd class="filter-search__kbd">/</kbd>
      </label>

      <div class="filter-bar__selects">
        <label class="select-wrap">
          <span class="sr-only">按作者筛选</span>
          <select v-model="authorModel" class="select">
            <option value="">全部作者</option>
            <option v-for="author in authorOptions" :key="author.name" :value="author.name">
              {{ author.name }}（{{ author.count }}）
            </option>
          </select>
        </label>

        <label class="select-wrap">
          <span class="sr-only">按标签筛选</span>
          <select v-model="tagModel" class="select">
            <option value="">全部标签</option>
            <option v-for="tag in visibleTags" :key="tag.name" :value="tag.name">
              #{{ tag.name }}（{{ tag.count }}）
            </option>
          </select>
        </label>

        <label class="select-wrap">
          <span class="sr-only">排序方式</span>
          <select v-model="sortModel" class="select">
            <option v-for="(label, value) in SORT_LABELS" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </label>

        <button
          type="button"
          class="chip filter-favorite"
          :aria-pressed="filters.favoritesOnly"
          :title="favoritesCount > 0 ? `只看收藏（${favoritesCount}）` : '收藏夹还是空的'"
          @click="patch({ favoritesOnly: !filters.favoritesOnly })"
        >
          <Heart
            :size="14"
            :fill="filters.favoritesOnly ? 'currentColor' : 'none'"
            aria-hidden="true"
          />
          只看收藏
          <span v-if="favoritesCount > 0" class="chip__count">{{ favoritesCount }}</span>
        </button>

        <div class="view-toggle" role="group" aria-label="视图模式">
          <button
            type="button"
            class="view-toggle__btn"
            :class="{ 'is-active': view === 'grid' }"
            :aria-pressed="view === 'grid'"
            aria-label="网格视图"
            title="网格视图"
            @click="emit('update:view', 'grid')"
          >
            <LayoutGrid :size="16" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="view-toggle__btn"
            :class="{ 'is-active': view === 'list' }"
            :aria-pressed="view === 'list'"
            aria-label="列表视图"
            title="列表视图"
            @click="emit('update:view', 'list')"
          >
            <List :size="16" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="view-toggle__btn"
            :class="{ 'is-active': view === 'text' }"
            :aria-pressed="view === 'text'"
            aria-label="文本总列表"
            title="文本总列表（不加载图片）"
            @click="emit('update:view', 'text')"
          >
            <Text :size="16" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>

    <div class="filter-bar__series" role="group" aria-label="按系列筛选">
      <button
        type="button"
        class="chip"
        :aria-pressed="!filters.series"
        @click="patch({ series: '' })"
      >
        全部
        <span class="chip__count">{{ total }}</span>
      </button>
      <button
        v-for="item in seriesOptions"
        :key="item.name"
        type="button"
        class="chip"
        :aria-pressed="filters.series === item.name"
        @click="patch({ series: filters.series === item.name ? '' : item.name })"
      >
        {{ item.name }}
        <span class="chip__count">{{ item.count }}</span>
      </button>
    </div>

    <div class="filter-bar__bottom">
      <p class="filter-bar__result">
        显示 <strong>{{ resultCount }}</strong> / {{ total }} 件作品
      </p>
      <div v-if="activeFilters.length > 0" class="filter-bar__active">
        <button
          v-for="item in activeFilters"
          :key="item.key"
          type="button"
          class="active-filter"
          :aria-label="`移除筛选：${item.label}`"
          @click="clearFilter(item.key)"
        >
          {{ item.label }}
          <X :size="12" aria-hidden="true" />
        </button>
        <button type="button" class="filter-bar__reset" @click="clearAll">
          <RotateCcw :size="13" aria-hidden="true" />
          重置
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.filter-bar {
  padding: 18px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}

.filter-bar__top {
  display: flex;
  gap: 14px;
  align-items: center;
  justify-content: space-between;
}

.filter-search {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: center;
  min-width: 220px;
  height: 44px;
  padding: 0 10px 0 14px;
  background: var(--bg-subtle);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  transition:
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease),
    box-shadow 0.2s var(--ease);
}

.filter-search:focus-within {
  background: var(--surface);
  border-color: var(--brand);
  box-shadow: 0 0 0 3px var(--brand-soft);
}

.filter-search__icon {
  flex: none;
  color: var(--faint);
}

.filter-search__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  font-size: 0.86rem;
  background: transparent;
  border: 0;
  outline: 0;
}

.filter-search__input::placeholder {
  color: var(--faint);
}

.filter-search__input::-webkit-search-cancel-button {
  display: none;
}

.filter-search__clear {
  display: grid;
  flex: none;
  width: 24px;
  height: 24px;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
}

.filter-search__clear:hover {
  color: var(--ink);
  background: var(--line);
}

.filter-search__kbd {
  flex: none;
  padding: 2px 7px;
  font-family: var(--font-ui);
  font-size: 0.65rem;
  color: var(--faint);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xs);
}

.filter-bar__selects {
  display: flex;
  gap: 8px;
  align-items: center;
}

.select-wrap {
  position: relative;
  display: inline-flex;
}

.select {
  height: 38px;
  max-width: 180px;
  padding: 0 30px 0 12px;
  overflow: hidden;
  font-size: 0.78rem;
  color: var(--ink-2);
  text-overflow: ellipsis;
  appearance: none;
  cursor: pointer;
  background: var(--surface)
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236f788a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")
    no-repeat right 11px center;
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  outline: none;
}

.select:hover {
  border-color: var(--line-strong);
}

.select:focus-visible {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px var(--brand-soft);
}

.filter-favorite {
  height: 38px;
  gap: 5px;
}

.view-toggle {
  display: inline-flex;
  padding: 3px;
  background: var(--bg-subtle);
  border-radius: var(--radius-full);
}

.view-toggle__btn {
  display: grid;
  width: 32px;
  height: 32px;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
  transition:
    color 0.18s var(--ease),
    background-color 0.18s var(--ease);
}

.view-toggle__btn:hover {
  color: var(--ink-2);
}

.view-toggle__btn.is-active {
  color: var(--ink);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
}

.filter-bar__series {
  display: flex;
  gap: 7px;
  align-items: center;
  padding-top: 14px;
  margin-top: 14px;
  overflow-x: auto;
  scrollbar-width: none;
  border-top: 1px solid var(--line);
}

.filter-bar__series::-webkit-scrollbar {
  display: none;
}

.filter-bar__bottom {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 20px;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  margin-top: 12px;
  border-top: 1px solid var(--line);
}

.filter-bar__result {
  font-size: 0.74rem;
  color: var(--faint);
}

.filter-bar__result strong {
  font-weight: 700;
  color: var(--ink-2);
}

.filter-bar__active {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.active-filter {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  padding: 4px 8px;
  font-size: 0.7rem;
  color: var(--brand-ink);
  background: var(--brand-soft);
  border-radius: var(--radius-xs);
}

.active-filter:hover {
  background: color-mix(in srgb, var(--brand) 16%, var(--surface));
}

.filter-bar__reset {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  padding: 4px 6px;
  font-size: 0.7rem;
  color: var(--faint);
}

.filter-bar__reset:hover {
  color: var(--danger);
}

@media (max-width: 1080px) {
  .filter-bar__top {
    flex-direction: column;
    align-items: stretch;
  }

  .filter-bar__selects {
    flex-wrap: wrap;
  }

  .select {
    max-width: 170px;
  }
}

@media (max-width: 640px) {
  .filter-bar {
    padding: 12px;
    border-radius: var(--radius-md);
  }

  .filter-search {
    min-width: 0;
    height: 46px;
    padding: 0 8px 0 12px;
  }

  .filter-search__input {
    font-size: 16px;
  }

  .filter-bar__selects {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .select-wrap,
  .select {
    width: 100%;
    max-width: none;
  }

  .select {
    height: 44px;
    padding-left: 12px;
    font-size: 16px;
  }

  .filter-favorite {
    grid-column: span 1;
    justify-content: center;
    height: 44px;
  }

  .view-toggle {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: repeat(3, 1fr);
    justify-self: stretch;
    padding: 3px;
    border-radius: 14px;
  }

  .view-toggle__btn {
    width: auto;
    height: 38px;
    border-radius: 11px;
  }

  .filter-bar__series {
    gap: 8px;
    padding-top: 12px;
    margin-top: 12px;
    padding-bottom: 2px;
    -webkit-overflow-scrolling: touch;
    mask-image: linear-gradient(to right, #000 calc(100% - 22px), transparent);
  }

  .filter-bar__bottom {
    gap: 8px;
    align-items: flex-start;
  }

  .active-filter,
  .filter-bar__reset {
    min-height: 30px;
  }

  .filter-search__kbd {
    display: none;
  }
}
</style>
