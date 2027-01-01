<script setup lang="ts">
import { ArrowUpRight, Code2, Keyboard } from '@lucide/vue'
import { RouterLink } from 'vue-router'

import BrandLogo from '@/components/BrandLogo.vue'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { series, stats } from '@/data/catalog'
import { SITE } from '@/data/site'

const year = new Date().getFullYear()
const topSeries = series.slice(0, 5)

const shortcutHelp = useShortcutHelp()

function openShortcutHelp(event: MouseEvent): void {
  shortcutHelp.open(event.currentTarget instanceof HTMLElement ? event.currentTarget : null)
}
</script>

<template>
  <footer class="site-footer">
    <div class="container-wide site-footer__inner">
      <div class="site-footer__brand">
        <BrandLogo size="lg" />
        <p class="site-footer__tagline">{{ SITE.tagline }}</p>
        <p class="site-footer__meta">
          {{ stats.artworks }} 幅作品 · {{ stats.series }} 个系列 · {{ stats.authors }} 位作者
        </p>
        <div class="site-footer__social">
          <a :href="SITE.github" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <Code2 :size="18" aria-hidden="true" />
          </a>
          <a :href="SITE.pixiv" target="_blank" rel="noopener noreferrer">Pixiv</a>
          <a :href="SITE.arcaeaWiki" target="_blank" rel="noopener noreferrer">Arcaea Wiki</a>
        </div>
        <button
          type="button"
          class="site-footer__shortcut"
          aria-haspopup="dialog"
          title="查看全部快捷键与触控手势"
          @click="openShortcutHelp"
        >
          <Keyboard :size="16" aria-hidden="true" />
          <span>快捷键与手势</span>
          <kbd aria-hidden="true">?</kbd>
        </button>
      </div>

      <div class="site-footer__columns">
        <div class="site-footer__column">
          <h2>浏览</h2>
          <RouterLink to="/gallery">全部作品</RouterLink>
          <RouterLink to="/ranking">排行榜</RouterLink>
          <RouterLink to="/favorites">我的收藏</RouterLink>
          <RouterLink to="/about">关于本站</RouterLink>
        </div>

        <div class="site-footer__column">
          <h2>系列</h2>
          <RouterLink
            v-for="item in topSeries"
            :key="item.name"
            :to="{ name: 'series', params: { name: item.name } }"
          >
            {{ item.name }}
            <span>{{ item.count }}</span>
          </RouterLink>
        </div>

        <div class="site-footer__column">
          <h2>链接</h2>
          <a
            v-for="link in SITE.friendLinks"
            :key="link.href"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ link.label }}
            <ArrowUpRight :size="13" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>

    <div class="container-wide site-footer__bottom">
      <p>
        © {{ SITE.startedYear }}–{{ year }} {{ SITE.author }} ·
        作品版权归原作者所有，本站为非商业个人收藏。
      </p>
      <p class="site-footer__build">
        Vue 3 · Vite · v{{ SITE.version }}
        <span aria-hidden="true">/</span>
        <a :href="SITE.github" target="_blank" rel="noopener noreferrer">源码</a>
      </p>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  padding-top: clamp(48px, 7vw, 80px);
  margin-top: clamp(40px, 6vw, 80px);
  background: var(--bg-subtle);
  border-top: 1px solid var(--line);
}

.site-footer__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.6fr);
  gap: clamp(40px, 7vw, 100px);
  padding-bottom: 56px;
}

.site-footer__tagline {
  max-width: 24ch;
  margin-top: 18px;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.6vw, 2rem);
  line-height: 1.35;
  color: var(--ink);
}

.site-footer__meta {
  margin-top: 12px;
  font-size: 0.78rem;
  color: var(--faint);
}

.site-footer__social {
  display: flex;
  gap: 18px;
  align-items: center;
  margin-top: 24px;
  font-size: 0.78rem;
  color: var(--muted);
}

.site-footer__social a {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  transition: color 0.2s var(--ease);
}

.site-footer__social a:hover {
  color: var(--brand-ink);
}

.site-footer__shortcut {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  padding: 8px 12px 8px 11px;
  margin-top: 22px;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--muted);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-xs);
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.site-footer__shortcut:hover {
  color: var(--brand-ink);
  background: var(--brand-softer);
  border-color: color-mix(in srgb, var(--brand) 24%, var(--line));
  transform: translateY(-1px);
}

.site-footer__shortcut kbd {
  display: inline-grid;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 600;
  line-height: 1;
  color: var(--brand-ink);
  background: var(--brand-soft);
  border: 1px solid color-mix(in srgb, var(--brand) 18%, var(--line));
  border-radius: 6px;
  place-items: center;
}

@media (pointer: coarse) {
  .site-footer__shortcut kbd {
    display: none;
  }
}

.site-footer__columns {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 28px;
}

.site-footer__column {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.site-footer__column h2 {
  margin-bottom: 8px;
  font-family: var(--font-ui);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: var(--faint);
  text-transform: uppercase;
}

.site-footer__column a {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  width: fit-content;
  font-size: 0.84rem;
  color: var(--muted);
  transition: color 0.2s var(--ease);
}

.site-footer__column a:hover {
  color: var(--ink);
}

.site-footer__column a span {
  font-size: 0.7rem;
  color: var(--faint);
}

.site-footer__bottom {
  display: flex;
  gap: 18px;
  align-items: center;
  justify-content: space-between;
  padding-top: 20px;
  padding-bottom: max(24px, env(safe-area-inset-bottom));
  font-size: 0.72rem;
  color: var(--faint);
  border-top: 1px solid var(--line);
}

.site-footer__build {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.site-footer__build a {
  color: var(--muted);
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-underline-offset: 3px;
}

/* Keep the footer's last row and the shortcut button clear of the fixed mobile
   tab bar (≈64px + safe area) that the shell mounts on small screens. */
@media (max-width: 900px) {
  .site-footer {
    padding-bottom: calc(88px + env(safe-area-inset-bottom));
  }
}

@media (max-width: 860px) {
  .site-footer__inner {
    grid-template-columns: 1fr;
    gap: 40px;
  }
}

@media (max-width: 560px) {
  .site-footer__columns {
    grid-template-columns: 1fr 1fr;
  }

  .site-footer__bottom {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>
