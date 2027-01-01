<script setup lang="ts">
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  CornerDownLeft,
  Flame,
  Search,
  Tags,
  UserRound,
  X,
} from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'

import ArtworkImage from '@/components/ArtworkImage.vue'
import MascotBubble from '@/components/MascotBubble.vue'
import { useBodyScrollLock } from '@/composables/useBodyScrollLock'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { useSearchPalette } from '@/composables/useSearchPalette'
import { authors, series, tagOptions } from '@/data/catalog'
import type { Artwork } from '@/data/types'
import { initialOf } from '@/lib/format'
import { searchCatalog } from '@/lib/palette'

type EntryKind = 'work' | 'author' | 'series' | 'tag'
type SearchScope = 'all' | EntryKind

interface PaletteEntry {
  key: string
  kind: EntryKind
  label: string
  meta: string
  to: RouteLocationRaw
  artwork?: Artwork
}

const router = useRouter()
const palette = useSearchPalette()
const container = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const selectedIndex = ref(0)
const scope = ref<SearchScope>('all')

useFocusTrap(container, palette.isOpen, () => palette.close())
useBodyScrollLock(palette.isOpen)

const results = computed(() => searchCatalog(palette.query.value))
const allEntries = computed<PaletteEntry[]>(() => {
  const list: PaletteEntry[] = []
  results.value.works.forEach((artwork) => {
    list.push({
      key: `work-${artwork.id}`,
      kind: 'work',
      label: artwork.title,
      meta: `${artwork.author} · ${artwork.series}`,
      to: { name: 'work', params: { id: artwork.id } },
      artwork,
    })
  })
  results.value.authors.forEach((author) => {
    list.push({
      key: `author-${author.name}`,
      kind: 'author',
      label: author.name,
      meta: `${author.count} 幅作品`,
      to: { name: 'author', params: { name: author.name } },
    })
  })
  results.value.series.forEach((item) => {
    list.push({
      key: `series-${item.name}`,
      kind: 'series',
      label: item.name,
      meta: `${item.count} 幅作品`,
      to: { name: 'series', params: { name: item.name } },
    })
  })
  results.value.tags.forEach((tag) => {
    list.push({
      key: `tag-${tag.name}`,
      kind: 'tag',
      label: `#${tag.name}`,
      meta: `${tag.count} 幅作品`,
      to: { name: 'gallery', query: { tag: tag.name } },
    })
  })
  return list
})

const scopeOptions = computed(() => {
  const counts: Record<EntryKind, number> = { work: 0, author: 0, series: 0, tag: 0 }
  allEntries.value.forEach((entry) => {
    counts[entry.kind] += 1
  })
  return [
    { value: 'all' as const, label: '全部', count: allEntries.value.length },
    { value: 'work' as const, label: '作品', count: counts.work },
    { value: 'author' as const, label: '作者', count: counts.author },
    { value: 'series' as const, label: '系列', count: counts.series },
    { value: 'tag' as const, label: '标签', count: counts.tag },
  ]
})

const entries = computed<PaletteEntry[]>(() =>
  scope.value === 'all'
    ? allEntries.value
    : allEntries.value.filter((entry) => entry.kind === scope.value),
)
const hasResults = computed(() => entries.value.length > 0)
const hotTags = computed(() => tagOptions.slice(0, 12))
const hotAuthors = computed(() => authors.slice(0, 6))
const hotSeries = computed(() => series.slice(0, 6))

watch(
  () => palette.query.value,
  () => {
    selectedIndex.value = 0
    scope.value = 'all'
  },
)

watch(scope, () => {
  selectedIndex.value = 0
})

watch(
  () => palette.isOpen.value,
  (open) => {
    if (open) {
      selectedIndex.value = 0
      scope.value = 'all'
      void nextTick(() => input.value?.focus())
    }
  },
)

function go(entry: PaletteEntry): void {
  palette.remember(palette.query.value)
  palette.close()
  void router.push(entry.to)
}

function goAll(): void {
  const term = palette.query.value.trim()
  if (!term) return
  palette.remember(term)
  palette.close()
  void router.push({ name: 'gallery', query: { q: term } })
}

function useRecent(term: string): void {
  palette.query.value = term
  void nextTick(() => input.value?.focus())
}

function removeRecent(event: Event, term: string): void {
  event.stopPropagation()
  palette.removeRecent(term)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (!hasResults.value) return
    selectedIndex.value = (selectedIndex.value + 1) % entries.value.length
    scrollSelected()
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (!hasResults.value) return
    selectedIndex.value = (selectedIndex.value - 1 + entries.value.length) % entries.value.length
    scrollSelected()
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const entry = entries.value[selectedIndex.value]
    if (entry) go(entry)
    else goAll()
  }
}

function scrollSelected(): void {
  void nextTick(() => {
    container.value
      ?.querySelector<HTMLElement>(`[data-index="${selectedIndex.value}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  })
}

const kindLabel: Record<EntryKind, string> = {
  work: '作品',
  author: '作者',
  series: '系列',
  tag: '标签',
}
</script>

<template>
  <Teleport to="body">
    <Transition name="palette">
      <div v-if="palette.isOpen.value" class="palette" @click.self="palette.close()">
        <section
          ref="container"
          class="palette__panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="palette-title"
        >
          <h2 id="palette-title" class="sr-only">搜索 Pising</h2>

          <div class="palette__search">
            <Search :size="20" class="palette__search-icon" aria-hidden="true" />
            <input
              ref="input"
              v-model="palette.query.value"
              type="search"
              class="palette__input"
              placeholder="搜索作品、作者、系列或标签…"
              autocomplete="off"
              spellcheck="false"
              data-autofocus
              @keydown="onKeydown"
            />
            <button
              v-if="palette.query.value"
              type="button"
              class="palette__clear"
              aria-label="清空搜索词"
              @click="palette.query.value = ''"
            >
              <X :size="15" aria-hidden="true" />
            </button>
            <kbd class="palette__esc">Esc</kbd>
            <button
              type="button"
              class="palette__close"
              aria-label="关闭搜索"
              @click="palette.close()"
            >
              <X :size="19" aria-hidden="true" />
            </button>
          </div>

          <nav v-if="palette.query.value.trim()" class="palette__scopes" aria-label="搜索范围">
            <button
              v-for="option in scopeOptions"
              :key="option.value"
              type="button"
              class="palette__scope"
              :class="{ 'is-active': scope === option.value }"
              :aria-pressed="scope === option.value"
              @click="scope = option.value"
            >
              {{ option.label }}
              <span>{{ option.count }}</span>
            </button>
          </nav>

          <div class="palette__results">
            <template v-if="palette.query.value.trim()">
              <template v-if="hasResults">
                <p class="palette__group-label">
                  {{ entries.length }} 个结果
                  <span>↑↓ 选择 · Enter 打开</span>
                </p>
                <button
                  v-for="(entry, index) in entries"
                  :key="entry.key"
                  type="button"
                  class="palette__item"
                  :class="{ 'is-selected': index === selectedIndex }"
                  :data-index="index"
                  role="option"
                  :aria-selected="index === selectedIndex"
                  @mouseenter="selectedIndex = index"
                  @click="go(entry)"
                >
                  <span class="palette__thumb" :class="`palette__thumb--${entry.kind}`">
                    <ArtworkImage
                      v-if="entry.artwork"
                      :image="entry.artwork.cover"
                      :alt="entry.artwork.title"
                      sizes="88px"
                      fit="cover"
                    />
                    <UserRound v-else-if="entry.kind === 'author'" :size="18" aria-hidden="true" />
                    <Tags v-else-if="entry.kind === 'tag'" :size="18" aria-hidden="true" />
                    <span v-else class="palette__initial">{{ initialOf(entry.label) }}</span>
                  </span>
                  <span class="palette__text">
                    <span class="palette__label">{{ entry.label }}</span>
                    <span class="palette__meta">
                      <span class="palette__kind">{{ kindLabel[entry.kind] }}</span>
                      {{ entry.meta }}
                    </span>
                  </span>
                  <ArrowUpRight :size="16" class="palette__arrow" aria-hidden="true" />
                </button>
              </template>

              <div v-else class="palette__empty">
                <MascotBubble
                  compact
                  :message="
                    scope === 'all'
                      ? `没有找到与「${palette.query.value}」相关的作品。换个短一点的词，或者让我带你去画廊？`
                      : `「${scopeOptions.find((item) => item.value === scope)?.label}」分类里没有匹配项，试试切换到全部。`
                  "
                />
                <button type="button" class="btn btn--soft btn--sm" @click="goAll">
                  在画廊中试试模糊搜索
                  <ArrowRight :size="14" aria-hidden="true" />
                </button>
              </div>

              <button type="button" class="palette__all" @click="goAll">
                查看「{{ palette.query.value }}」的全部结果
                <CornerDownLeft :size="14" aria-hidden="true" />
              </button>
            </template>

            <template v-else>
              <template v-if="palette.recentSearches.value.length > 0">
                <p class="palette__group-label">
                  最近搜索
                  <button type="button" @click="palette.clearRecent()">清空</button>
                </p>
                <div
                  v-for="term in palette.recentSearches.value"
                  :key="term"
                  class="palette__recent"
                >
                  <button type="button" class="palette__recent-main" @click="useRecent(term)">
                    <Clock3 :size="15" aria-hidden="true" />
                    <span>{{ term }}</span>
                  </button>
                  <button
                    type="button"
                    class="palette__recent-remove"
                    aria-label="移除这条搜索记录"
                    @click="removeRecent($event, term)"
                  >
                    <X :size="13" aria-hidden="true" />
                  </button>
                </div>
              </template>

              <div class="palette__hints">
                <p class="palette__group-label">
                  <span class="palette__hint-title">
                    <Flame :size="13" aria-hidden="true" />
                    热门标签
                  </span>
                  <span>点一下直接搜索</span>
                </p>
                <div class="palette__suggestions">
                  <button
                    v-for="tag in hotTags"
                    :key="tag.name"
                    type="button"
                    class="chip"
                    @click="useRecent(tag.name)"
                  >
                    #{{ tag.name }}
                    <span class="chip__count">{{ tag.count }}</span>
                  </button>
                </div>

                <p class="palette__group-label">热门作者</p>
                <div class="palette__suggestions">
                  <button
                    v-for="author in hotAuthors"
                    :key="author.name"
                    type="button"
                    class="chip"
                    @click="useRecent(author.name)"
                  >
                    {{ author.name }}
                    <span class="chip__count">{{ author.count }}</span>
                  </button>
                </div>

                <p class="palette__group-label">按系列</p>
                <div class="palette__suggestions">
                  <button
                    v-for="item in hotSeries"
                    :key="item.name"
                    type="button"
                    class="chip"
                    @click="useRecent(item.name)"
                  >
                    {{ item.name }}
                    <span class="chip__count">{{ item.count }}</span>
                  </button>
                </div>
              </div>
            </template>
          </div>

          <footer class="palette__footer">
            <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
            <span><kbd>Enter</kbd> 打开</span>
            <span><kbd>Esc</kbd> 关闭</span>
            <button type="button" @click="palette.close()">关闭</button>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.palette {
  position: fixed;
  inset: 0;
  z-index: 250;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: max(10vh, 56px) 18px 18px;
  background: var(--overlay);
  backdrop-filter: blur(8px);
}

.palette__panel {
  display: flex;
  flex-direction: column;
  width: min(100%, 660px);
  max-height: min(72vh, 640px);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
}

.palette__search {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 16px 18px;
  border-bottom: 1px solid var(--line);
}

.palette__search-icon {
  flex: none;
  color: var(--brand);
}

.palette__input {
  flex: 1;
  min-width: 0;
  height: 32px;
  font-size: 1.02rem;
  background: transparent;
  border: 0;
  outline: 0;
}

.palette__input::placeholder {
  color: var(--faint);
}

.palette__input::-webkit-search-cancel-button {
  display: none;
}

.palette__esc {
  flex: none;
  padding: 3px 7px;
  font-family: var(--font-ui);
  font-size: 0.64rem;
  color: var(--faint);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: var(--radius-xs);
}

.palette__close {
  display: none;
  flex: none;
  width: 40px;
  height: 40px;
  margin-right: -6px;
  color: var(--ink-2);
  border-radius: 50%;
  place-items: center;
}

.palette__close:hover {
  background: var(--bg-subtle);
}

.palette__clear {
  display: grid;
  flex: none;
  width: 26px;
  height: 26px;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
}

.palette__clear:hover {
  color: var(--ink);
  background: var(--bg-subtle);
}

.palette__scopes {
  display: flex;
  gap: 4px;
  padding: 0 14px 10px;
  overflow-x: auto;
  scrollbar-width: none;
}

.palette__scopes::-webkit-scrollbar {
  display: none;
}

.palette__scope {
  display: inline-flex;
  flex: none;
  gap: 5px;
  align-items: center;
  padding: 5px 10px;
  font-size: 0.7rem;
  color: var(--muted);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  transition:
    color 0.15s var(--ease),
    background-color 0.15s var(--ease),
    border-color 0.15s var(--ease);
}

.palette__scope span {
  font-size: 0.6rem;
  color: var(--faint);
}

.palette__scope:hover {
  color: var(--ink);
  background: var(--bg-subtle);
}

.palette__scope.is-active {
  color: var(--brand-ink);
  background: var(--brand-softer);
  border-color: color-mix(in srgb, var(--brand) 20%, var(--line));
}

.palette__scope.is-active span {
  color: var(--brand-ink);
}

.palette__results {
  flex: 1;
  padding: 10px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.palette__group-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--faint);
  text-transform: uppercase;
}

.palette__group-label span {
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
}

.palette__group-label button {
  font-size: 0.68rem;
  color: var(--muted);
  text-transform: none;
}

.palette__group-label button:hover {
  color: var(--danger);
}

.palette__item {
  display: flex;
  gap: 12px;
  align-items: center;
  width: 100%;
  padding: 8px 10px;
  text-align: left;
  border-radius: var(--radius-sm);
  transition: background-color 0.12s var(--ease);
}

.palette__item.is-selected,
.palette__item:hover {
  background: var(--brand-soft);
}

.palette__thumb {
  display: grid;
  flex: none;
  width: 42px;
  height: 42px;
  overflow: hidden;
  color: var(--brand-ink);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  place-items: center;
}

.palette__thumb :deep(.artwork-image) {
  width: 100%;
  height: 100%;
}

.palette__thumb--author,
.palette__thumb--tag {
  border-radius: var(--radius-full);
}

.palette__initial {
  font-family: var(--font-display);
  font-size: 1.3rem;
  color: var(--ink-2);
}

.palette__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.palette__label {
  overflow: hidden;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.palette__meta {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-top: 2px;
  overflow: hidden;
  font-size: 0.7rem;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.palette__kind {
  padding: 1px 5px;
  font-size: 0.6rem;
  color: var(--faint);
  background: var(--bg-subtle);
  border-radius: 3px;
}

.palette__arrow {
  flex: none;
  color: var(--faint);
  opacity: 0;
}

.palette__item.is-selected .palette__arrow {
  opacity: 1;
}

.palette__recent {
  display: flex;
  gap: 4px;
  align-items: center;
  border-radius: var(--radius-sm);
}

.palette__recent:hover {
  background: var(--bg-subtle);
}

.palette__recent-main {
  display: flex;
  flex: 1;
  gap: 10px;
  align-items: center;
  min-width: 0;
  padding: 10px 4px 10px 12px;
  font-size: 0.84rem;
  color: var(--ink-2);
  text-align: left;
  border-radius: var(--radius-sm) 0 0 var(--radius-sm);
}

.palette__recent-main > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.palette__recent-remove {
  display: grid;
  flex: none;
  width: 30px;
  height: 30px;
  margin-right: 4px;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
}

.palette__recent-remove:hover {
  color: var(--danger);
  background: var(--danger-soft);
}

.palette__hints {
  padding: 8px 2px;
}

.palette__suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 2px 10px 8px;
}

.palette__hint-title {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  color: var(--brand-ink);
}

.palette__all {
  display: flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  width: calc(100% - 12px);
  padding: 10px;
  margin: 8px 6px 4px;
  font-size: 0.76rem;
  color: var(--brand-ink);
  background: var(--brand-softer);
  border-radius: var(--radius-sm);
}

.palette__all:hover {
  background: var(--brand-soft);
}

.palette__empty {
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: flex-start;
  padding: 28px 18px;
  font-size: 0.84rem;
  color: var(--muted);
}

.palette__footer {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 10px 16px;
  font-size: 0.66rem;
  color: var(--faint);
  border-top: 1px solid var(--line);
}

.palette__footer kbd {
  padding: 1px 4px;
  margin-right: 2px;
  font-family: var(--font-ui);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: 3px;
}

.palette__footer button {
  margin-left: auto;
  font-size: 0.7rem;
  color: var(--muted);
}

.palette__footer button:hover {
  color: var(--ink);
}

.palette-enter-active,
.palette-leave-active {
  transition: opacity 0.2s var(--ease);
}

.palette-enter-active .palette__panel,
.palette-leave-active .palette__panel {
  transition: transform 0.25s var(--ease);
}

.palette-enter-from,
.palette-leave-to {
  opacity: 0;
}

.palette-enter-from .palette__panel {
  transform: translateY(-10px) scale(0.985);
}

@media (max-width: 640px) {
  .palette {
    align-items: stretch;
    padding: 0;
  }

  .palette__panel {
    width: 100%;
    max-height: 100dvh;
    height: 100dvh;
    border: 0;
    border-radius: 0;
  }

  .palette__search {
    gap: 8px;
    padding: 12px 12px 12px max(16px, env(safe-area-inset-left));
    padding-top: max(12px, env(safe-area-inset-top));
  }

  .palette__search-icon {
    margin-left: 2px;
  }

  .palette__input {
    height: 40px;
    font-size: 16px;
  }

  .palette__esc {
    display: none;
  }

  .palette__close {
    display: grid;
    width: 44px;
    height: 44px;
    margin-right: -8px;
  }

  .palette__clear {
    width: 32px;
    height: 32px;
  }

  .palette__scopes {
    gap: 6px;
    padding: 0 12px 10px;
    mask-image: linear-gradient(to right, #000 calc(100% - 20px), transparent);
  }

  .palette__scope {
    min-height: 36px;
    padding: 0 12px;
    font-size: 0.8rem;
    background: var(--bg-subtle);
  }

  .palette__scope.is-active {
    background: var(--brand-soft);
  }

  .palette__results {
    padding: 6px 8px 16px;
    -webkit-overflow-scrolling: touch;
  }

  .palette__item {
    gap: 11px;
    min-height: 58px;
    padding: 8px 8px;
  }

  .palette__thumb {
    width: 48px;
    height: 48px;
  }

  .palette__label {
    font-size: 0.93rem;
  }

  .palette__meta {
    font-size: 0.72rem;
  }

  .palette__arrow {
    opacity: 0.45;
  }

  .palette__recent-main {
    min-height: 48px;
    padding-left: 12px;
    font-size: 0.9rem;
  }

  .palette__recent-remove {
    width: 40px;
    height: 40px;
  }

  .palette__group-label {
    padding: 10px 8px 6px;
  }

  .palette__suggestions {
    padding: 2px 8px 10px;
  }

  .palette__footer {
    display: none;
  }
}
</style>
