<script setup lang="ts">
import { Download, Heart, Trash2 } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import ArtworkGrid from '@/components/ArtworkGrid.vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
import { useFavorites } from '@/composables/useFavorites'
import { usePageMeta } from '@/composables/usePageMeta'
import { pushToast } from '@/composables/useToast'
import { artworksById } from '@/data/catalog'
import { SITE } from '@/data/site'
import { exportJson } from '@/lib/share'

const favorites = useFavorites()

usePageMeta({
  title: '我的收藏',
  description: '保存在此浏览器中的 Pising 收藏夹。',
  path: '/favorites',
})

const works = computed(() =>
  favorites.orderedEntries.value
    .map((entry) => artworksById.get(entry.id))
    .filter((artwork) => artwork !== undefined),
)

function clearAll(): void {
  const snapshot = favorites.clear()
  pushToast(`已清空 ${snapshot.length} 幅收藏`, {
    action: {
      label: '撤销',
      run: () => {
        favorites.restore(snapshot)
        pushToast('收藏已恢复', { tone: 'success' })
      },
    },
  })
}

function exportFavorites(): void {
  exportJson(`pising-favorites-${new Date().toISOString().slice(0, 10)}.json`, {
    site: SITE.name,
    version: SITE.version,
    exportedAt: new Date().toISOString(),
    count: works.value.length,
    favorites: favorites.entries.value.map((entry) => {
      const artwork = artworksById.get(entry.id)
      return {
        id: entry.id,
        addedAt: entry.addedAt,
        title: artwork?.title ?? '',
        author: artwork?.author ?? '',
        series: artwork?.series ?? '',
        url: `${SITE.url}/works/${entry.id}`,
      }
    }),
  })
  pushToast('收藏清单已导出', { tone: 'success' })
}
</script>

<template>
  <div class="favorites-page">
    <PageHeader
      eyebrow="Collection"
      title="我的收藏"
      description="收藏只保存在当前浏览器里，不会上传，也不会有账号同步。喜欢的画，留在一个安静的角落就好。"
      :count="String(favorites.count.value)"
    >
      <template #actions>
        <button
          v-if="favorites.count.value > 0"
          type="button"
          class="btn btn--ghost btn--sm"
          @click="exportFavorites"
        >
          <Download :size="15" aria-hidden="true" />
          导出清单
        </button>
      </template>
    </PageHeader>

    <div class="container-wide favorites-page__body">
      <template v-if="works.length > 0">
        <div class="favorites-toolbar">
          <p>
            <Heart :size="15" fill="currentColor" aria-hidden="true" />
            {{ favorites.count.value }} 幅画，保存在这台设备的浏览器中。点卡片右上角的图钉可置顶。
          </p>
          <button type="button" class="favorites-toolbar__clear" @click="clearAll">
            <Trash2 :size="14" aria-hidden="true" />
            清空收藏
          </button>
        </div>
        <ArtworkGrid :works="works" pinnable />
        <div class="favorites-page__note">
          <p>换浏览器或清除站点数据后，收藏会消失。可以先用「导出清单」留一份备份。</p>
          <RouterLink to="/gallery">继续逛画廊 →</RouterLink>
        </div>
      </template>

      <EmptyState
        v-else
        title="收藏夹还是空的"
        description="在任意作品卡片或详情页点一下心形按钮，它就会出现在这里。"
        mascot="收藏夹空着也没关系。先让我带你随机抽一幅，或者去画廊慢慢挑。"
      >
        <RouterLink to="/gallery" class="btn btn--primary">去画廊挑几幅</RouterLink>
        <RouterLink to="/ranking" class="btn btn--ghost">看看热度榜</RouterLink>
      </EmptyState>
    </div>
  </div>
</template>

<style scoped>
.favorites-page__body {
  padding-top: 8px;
  padding-bottom: 76px;
}

.favorites-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 18px;
  margin-bottom: 24px;
  border-bottom: 1px solid var(--line);
}

.favorites-toolbar p {
  display: flex;
  flex: 1 1 320px;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  min-width: 0;
  font-size: 0.78rem;
  line-height: 1.7;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.favorites-toolbar p svg {
  flex: none;
  color: var(--rose);
}

.favorites-toolbar__clear {
  display: inline-flex;
  flex: none;
  gap: 5px;
  align-items: center;
  font-size: 0.72rem;
  color: var(--faint);
  white-space: nowrap;
}

.favorites-toolbar__clear:hover {
  color: var(--danger);
}

.favorites-page__note {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 22px;
  align-items: flex-start;
  justify-content: space-between;
  padding-top: 30px;
  margin-top: 30px;
  font-size: 0.72rem;
  color: var(--faint);
  border-top: 1px solid var(--line);
}

.favorites-page__note p {
  flex: 1 1 46ch;
  min-width: 0;
  line-height: 1.75;
  overflow-wrap: anywhere;
}

.favorites-page__note a {
  flex: none;
  color: var(--brand-ink);
  white-space: nowrap;
}
</style>
