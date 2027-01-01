<script setup lang="ts">
import { Heart, House, Images, List, Trophy } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { useFavorites } from '@/composables/useFavorites'

const favorites = useFavorites()

const items = computed(() => [
  { to: '/', label: '首页', icon: House, exact: true, badge: 0 },
  { to: '/gallery', label: '画廊', icon: Images, exact: false, badge: 0 },
  { to: '/ranking', label: '排行', icon: Trophy, exact: false, badge: 0 },
  { to: '/catalog', label: '目录', icon: List, exact: false, badge: 0 },
  {
    to: '/favorites',
    label: '收藏',
    icon: Heart,
    exact: false,
    badge: favorites.count.value,
  },
])
</script>

<template>
  <nav class="mobile-tabbar" aria-label="移动端主导航">
    <RouterLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      class="mobile-tabbar__item"
      :class="{ 'mobile-tabbar__item--favorites': item.to === '/favorites' }"
      :aria-label="item.badge > 0 ? `${item.label}，${item.badge} 幅` : item.label"
    >
      <span class="mobile-tabbar__icon">
        <component :is="item.icon" :size="20" :stroke-width="1.9" aria-hidden="true" />
        <span v-if="item.badge > 0" class="mobile-tabbar__badge" aria-hidden="true">
          {{ item.badge > 99 ? '99+' : item.badge }}
        </span>
      </span>
      <span class="mobile-tabbar__label">{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.mobile-tabbar {
  position: fixed;
  bottom: max(10px, env(safe-area-inset-bottom));
  left: 50%;
  z-index: 46;
  display: none;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 2px;
  width: min(calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right)), 520px);
  padding: 6px;
  background: color-mix(in srgb, var(--surface-glass) 88%, transparent);
  border: 1px solid color-mix(in srgb, var(--line) 86%, transparent);
  border-radius: 24px;
  box-shadow:
    0 16px 40px color-mix(in srgb, var(--ink) 16%, transparent),
    0 2px 8px color-mix(in srgb, var(--ink) 8%, transparent);
  backdrop-filter: blur(22px) saturate(165%);
  transform: translateX(-50%);
}

.mobile-tabbar__item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1px;
  align-items: center;
  justify-content: center;
  min-height: 54px;
  padding: 4px 2px;
  font-size: 0.62rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--muted);
  border-radius: 18px;
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease);
}

.mobile-tabbar__item:hover {
  color: var(--ink);
}

.mobile-tabbar__item.router-link-active {
  color: var(--brand-ink);
  background: var(--brand-soft);
}

.mobile-tabbar__icon {
  position: relative;
  display: grid;
  width: 34px;
  height: 26px;
  place-items: center;
  transition: transform 0.2s var(--ease);
}

.mobile-tabbar__item.router-link-active .mobile-tabbar__icon {
  transform: translateY(-1px);
}

.mobile-tabbar__badge {
  position: absolute;
  top: -3px;
  right: -2px;
  display: grid;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  font-size: 0.55rem;
  font-weight: 700;
  line-height: 16px;
  color: var(--inverse);
  background: var(--rose-strong);
  border: 2px solid var(--surface);
  border-radius: var(--radius-full);
  place-items: center;
}

.mobile-tabbar__item--favorites.router-link-active {
  color: var(--rose-strong);
  background: var(--rose-soft);
}

.mobile-tabbar__label {
  letter-spacing: 0.02em;
}

@media (max-width: 900px) {
  .mobile-tabbar {
    display: grid;
  }
}

@media (orientation: landscape) and (max-height: 620px) {
  .mobile-tabbar {
    bottom: max(5px, env(safe-area-inset-bottom));
    padding: 4px;
    border-radius: 20px;
  }

  .mobile-tabbar__item {
    flex-direction: row;
    gap: 5px;
    min-height: 42px;
    padding: 2px;
    border-radius: 15px;
  }

  .mobile-tabbar__icon {
    width: 24px;
    height: 22px;
  }

  .mobile-tabbar__label {
    font-size: 0.6rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mobile-tabbar__item,
  .mobile-tabbar__icon {
    transition: none;
  }
}
</style>
