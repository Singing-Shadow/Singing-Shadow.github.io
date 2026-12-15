<script setup lang="ts">
import { Heart, Menu, Search, X } from '@lucide/vue'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import BrandLogo from '@/components/BrandLogo.vue'
import FontSwitcher from '@/components/FontSwitcher.vue'
import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import { useBodyScrollLock } from '@/composables/useBodyScrollLock'
import { useFavorites } from '@/composables/useFavorites'
import { useSearchPalette } from '@/composables/useSearchPalette'
import { stats } from '@/data/catalog'

const route = useRoute()
const favorites = useFavorites()
const search = useSearchPalette()
const menuOpen = ref(false)

const navItems = [
  { to: '/gallery', label: '画廊' },
  { to: '/ranking', label: '排行榜' },
  { to: '/catalog', label: '总目录' },
  { to: '/about', label: '关于' },
]

useBodyScrollLock(menuOpen)

function closeMenu(): void {
  menuOpen.value = false
}

function openMobileSearch(): void {
  search.open()
  closeMenu()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') closeMenu()
}

watch(
  () => route.fullPath,
  () => closeMenu(),
)

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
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
          <kbd class="search-trigger__kbd">Ctrl K</kbd>
        </button>

        <RouterLink to="/favorites" class="header-favorite" aria-label="打开收藏夹" title="收藏夹">
          <Heart :size="18" :stroke-width="1.9" aria-hidden="true" />
          <span v-if="favorites.count.value > 0" class="header-favorite__badge">
            {{ favorites.count.value }}
          </span>
        </RouterLink>

        <FontSwitcher />
        <ThemeSwitcher />

        <button
          type="button"
          class="menu-toggle"
          :aria-expanded="menuOpen"
          aria-controls="mobile-menu"
          aria-label="打开菜单"
          @click="menuOpen = !menuOpen"
        >
          <X v-if="menuOpen" :size="20" aria-hidden="true" />
          <Menu v-else :size="20" aria-hidden="true" />
        </button>
      </div>
    </div>

    <Transition name="drawer">
      <div v-if="menuOpen" id="mobile-menu" class="mobile-menu" aria-label="移动端导航">
        <button
          type="button"
          class="mobile-menu__search"
          aria-label="搜索作品、作者与标签"
          @click="openMobileSearch"
        >
          <Search :size="18" aria-hidden="true" />
          搜索作品、作者、标签
        </button>
        <nav class="mobile-menu__nav" aria-label="移动端主导航">
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="mobile-menu__link"
          >
            {{ item.label }}
          </RouterLink>
          <RouterLink to="/favorites" class="mobile-menu__link">
            收藏
            <span v-if="favorites.count.value > 0" class="mobile-menu__badge">
              {{ favorites.count.value }}
            </span>
          </RouterLink>
        </nav>
        <p class="mobile-menu__note">
          {{ stats.artworks }} 幅插画 · {{ stats.series }} 个系列 · {{ stats.authors }} 位作者
        </p>
      </div>
    </Transition>
  </header>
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

.menu-toggle {
  display: none;
  width: 40px;
  height: 40px;
  color: var(--ink-2);
  border-radius: var(--radius-full);
  place-items: center;
}

.menu-toggle:hover {
  background: var(--bg-subtle);
}

.mobile-menu {
  display: none;
}

.drawer-enter-active,
.drawer-leave-active {
  transition:
    opacity 0.2s var(--ease),
    transform 0.25s var(--ease);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
  transform: translateY(-8px);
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

  .menu-toggle {
    display: grid;
  }

  .mobile-menu {
    display: block;
    padding: 16px var(--gutter) 28px;
    background: var(--bg);
    border-bottom: 1px solid var(--line);
    box-shadow: var(--shadow-md);
  }

  .mobile-menu__search {
    display: flex;
    gap: 10px;
    align-items: center;
    width: 100%;
    height: 46px;
    padding: 0 16px;
    font-size: 0.88rem;
    color: var(--muted);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
  }

  .mobile-menu__nav {
    display: flex;
    flex-direction: column;
    margin-top: 18px;
  }

  .mobile-menu__link {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 14px 4px;
    font-family: var(--font-display);
    font-size: 1.7rem;
    color: var(--ink);
    border-bottom: 1px solid var(--line);
  }

  .mobile-menu__badge {
    display: grid;
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    font-family: var(--font-ui);
    font-size: 0.68rem;
    color: var(--rose-strong);
    background: var(--rose-soft);
    border-radius: var(--radius-full);
    place-items: center;
  }

  .mobile-menu__note {
    margin-top: 18px;
    font-size: 0.74rem;
    color: var(--faint);
  }
}

@media (max-width: 640px) {
  .header-favorite {
    display: none;
  }

  .site-header__inner {
    gap: 12px;
  }
}
</style>
