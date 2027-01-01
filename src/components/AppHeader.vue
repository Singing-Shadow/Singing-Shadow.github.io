<script setup lang="ts">
import { Heart, Search } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import BrandLogo from '@/components/BrandLogo.vue'
import FontSwitcher from '@/components/FontSwitcher.vue'
import MobileTabBar from '@/components/MobileTabBar.vue'
import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import { useFavorites } from '@/composables/useFavorites'
import { useSearchPalette } from '@/composables/useSearchPalette'

const favorites = useFavorites()
const search = useSearchPalette()
const searchKeyHint = computed(() =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K',
)

const navItems = [
  { to: '/gallery', label: '画廊' },
  { to: '/ranking', label: '排行榜' },
  { to: '/catalog', label: '总目录' },
  { to: '/about', label: '关于' },
]
</script>

<template>
  <header class="site-header">
    <div class="container-wide site-header__inner">
      <BrandLogo />

      <nav class="site-nav" aria-label="主导航">
        <RouterLink v-for="item in navItems" :key="item.to" :to="item.to" class="site-nav__link">
          {{ item.label }}
          <span class="site-nav__dot" aria-hidden="true"></span>
        </RouterLink>
        <RouterLink to="/favorites" class="site-nav__link site-nav__link--favorites">
          收藏
          <span v-if="favorites.count.value > 0" class="site-nav__badge">
            {{ favorites.count.value }}
          </span>
          <span class="site-nav__dot" aria-hidden="true"></span>
        </RouterLink>
      </nav>

      <div class="site-header__actions">
        <button
          type="button"
          class="search-trigger"
          aria-label="搜索作品、作者与标签"
          @click="search.open()"
        >
          <Search :size="17" :stroke-width="2" aria-hidden="true" />
          <span class="search-trigger__text">搜索作品、作者、标签</span>
          <kbd class="search-trigger__kbd">{{ searchKeyHint }}</kbd>
        </button>

        <RouterLink to="/favorites" class="header-favorite" aria-label="打开收藏夹" title="收藏夹">
          <Heart :size="18" :stroke-width="1.9" aria-hidden="true" />
          <span v-if="favorites.count.value > 0" class="header-favorite__badge">
            {{ favorites.count.value }}
          </span>
        </RouterLink>

        <FontSwitcher />
        <ThemeSwitcher />
      </div>
    </div>
  </header>
  <MobileTabBar />
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--surface-glass);
  border-bottom: 1px solid color-mix(in srgb, var(--line) 80%, transparent);
  backdrop-filter: blur(18px) saturate(150%);
}

.site-header__inner {
  display: flex;
  gap: 24px;
  align-items: center;
  height: var(--header-height);
}

.site-nav {
  display: flex;
  gap: 4px;
  align-items: center;
  margin-left: 12px;
}

.site-nav__link {
  position: relative;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 8px 12px;
  font-size: 0.86rem;
  font-weight: 550;
  color: var(--muted);
  border-radius: var(--radius-full);
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease);
}

.site-nav__link:hover {
  color: var(--ink);
  background: var(--bg-subtle);
}

.site-nav__link.router-link-active {
  color: var(--ink);
  background: var(--bg-subtle);
}

.site-nav__dot {
  position: absolute;
  bottom: 3px;
  left: 50%;
  width: 4px;
  height: 4px;
  background: var(--brand);
  border-radius: 50%;
  opacity: 0;
  transform: translateX(-50%) scale(0.4);
  transition:
    opacity 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.site-nav__link.router-link-active .site-nav__dot {
  opacity: 1;
  transform: translateX(-50%) scale(1);
}

.site-nav__badge {
  display: inline-grid;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  font-size: 0.63rem;
  font-weight: 700;
  line-height: 18px;
  color: var(--rose-strong);
  background: var(--rose-soft);
  border-radius: var(--radius-full);
  place-items: center;
}

.site-header__actions {
  display: flex;
  gap: 4px;
  align-items: center;
  margin-left: auto;
}

.search-trigger {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 240px;
  height: 38px;
  padding: 0 10px 0 12px;
  margin-right: 6px;
  font-size: 0.78rem;
  color: var(--muted);
  background: var(--bg-subtle);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease);
}

.search-trigger:hover {
  color: var(--ink-2);
  background: var(--surface);
  border-color: var(--line);
}

.search-trigger__text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-trigger__kbd {
  padding: 2px 6px;
  margin-left: auto;
  font-family: var(--font-ui);
  font-size: 0.62rem;
  font-weight: 600;
  color: var(--faint);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xs);
}

.header-favorite {
  position: relative;
  display: grid;
  width: 40px;
  height: 40px;
  color: var(--ink-2);
  border-radius: var(--radius-full);
  place-items: center;
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease);
}

.header-favorite:hover {
  color: var(--rose);
  background: var(--rose-soft);
}

.header-favorite__badge {
  position: absolute;
  top: 3px;
  right: 2px;
  display: grid;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  font-size: 0.58rem;
  font-weight: 700;
  line-height: 16px;
  color: var(--inverse);
  background: var(--rose-strong);
  border: 2px solid var(--surface-glass);
  border-radius: var(--radius-full);
  place-items: center;
}

@media (max-width: 1080px) {
  .search-trigger {
    min-width: 40px;
    width: 40px;
    padding: 0;
    justify-content: center;
    background: transparent;
  }

  .search-trigger__text,
  .search-trigger__kbd {
    display: none;
  }
}

@media (max-width: 900px) {
  .site-nav {
    display: none;
  }

  .site-header__inner {
    gap: 12px;
  }

  .search-trigger,
  .header-favorite {
    width: 44px;
    height: 44px;
  }
}

@media (max-width: 640px) {
  .header-favorite {
    display: none;
  }

  .site-header__inner {
    gap: 12px;
  }

  .site-header__actions {
    gap: 2px;
  }
}
</style>
