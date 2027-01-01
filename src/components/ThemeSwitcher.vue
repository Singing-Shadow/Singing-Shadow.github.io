<script setup lang="ts">
import { Check, Palette } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import {
  THEME_DESCRIPTIONS,
  THEME_LABELS,
  THEME_META,
  THEME_ORDER,
  useTheme,
  type ThemeName,
  type ThemePreference,
} from '@/composables/useTheme'

const { preference, setTheme } = useTheme()
const route = useRoute()
const root = ref<HTMLElement | null>(null)
const open = ref(false)

const currentLabel = computed(() => `主题：${THEME_LABELS[preference.value]}`)
const isTheme = (value: ThemePreference): value is ThemeName => value !== 'system'

function choose(theme: ThemePreference): void {
  setTheme(theme)
  open.value = false
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!open.value) return
  if (!root.value?.contains(event.target as Node)) open.value = false
}

function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    open.value = false
    root.value?.querySelector<HTMLButtonElement>('.theme-switcher')?.focus()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onDocumentKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onDocumentKeydown)
})

watch(
  () => route?.fullPath,
  () => {
    open.value = false
  },
)
</script>

<template>
  <div ref="root" class="theme">
    <button
      type="button"
      class="theme-switcher"
      :title="currentLabel"
      :aria-label="`${currentLabel}，打开主题菜单`"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click="open = !open"
    >
      <Palette :size="18" :stroke-width="1.8" aria-hidden="true" />
    </button>

    <Transition name="fade">
      <div v-if="open" class="theme-menu" role="menu" aria-label="选择主题">
        <div class="theme-menu__head">
          <p class="theme-menu__title">界面主题</p>
          <span class="theme-menu__count">8 套配色</span>
        </div>

        <button
          v-for="theme in THEME_ORDER"
          :key="theme"
          type="button"
          class="theme-menu__option"
          :class="{ 'is-active': preference === theme }"
          role="menuitemradio"
          :aria-checked="preference === theme"
          @click="choose(theme)"
        >
          <span
            v-if="isTheme(theme)"
            class="theme-menu__swatch"
            :style="{ background: THEME_META[theme].swatch[0] }"
            aria-hidden="true"
          >
            <span :style="{ background: THEME_META[theme].swatch[1] }"></span>
            <span :style="{ background: THEME_META[theme].swatch[2] }"></span>
          </span>
          <span v-else class="theme-menu__swatch theme-menu__swatch--auto" aria-hidden="true">
            <span></span>
            <span></span>
          </span>

          <span class="theme-menu__text">
            <span>
              {{ THEME_LABELS[theme] }}
              <em v-if="theme === 'sakura'">默认</em>
            </span>
            <small>{{ THEME_DESCRIPTIONS[theme] }}</small>
          </span>
          <Check
            v-if="preference === theme"
            :size="15"
            class="theme-menu__check"
            aria-hidden="true"
          />
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.theme {
  position: relative;
}

.theme-switcher {
  display: inline-grid;
  width: 40px;
  height: 40px;
  color: var(--ink-2);
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  place-items: center;
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease);
}

.theme-switcher:hover,
.theme-switcher[aria-expanded='true'] {
  color: var(--ink);
  background: var(--bg-subtle);
  border-color: var(--line);
}

.theme-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 80;
  width: 264px;
  max-height: min(76vh, 560px);
  padding: 8px;
  overflow: auto;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}

.theme-menu__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px 7px;
}

.theme-menu__title {
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--faint);
  text-transform: uppercase;
}

.theme-menu__count {
  font-size: 0.6rem;
  color: var(--faint);
}

.theme-menu__option {
  display: flex;
  gap: 9px;
  align-items: center;
  width: 100%;
  padding: 7px 8px;
  text-align: left;
  border-radius: var(--radius-sm);
  transition: background-color 0.15s var(--ease);
}

.theme-menu__option:hover,
.theme-menu__option.is-active {
  background: var(--bg-subtle);
}

.theme-menu__swatch {
  position: relative;
  display: flex;
  flex: none;
  align-items: flex-end;
  justify-content: flex-end;
  width: 32px;
  height: 32px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 9px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35);
}

.theme-menu__swatch span {
  width: 13px;
  height: 13px;
  margin: 0 -2px -2px 0;
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-radius: 50%;
}

.theme-menu__swatch span:first-child {
  margin-right: -5px;
}

.theme-menu__swatch--auto {
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--surface) 0 48%, var(--ink) 52% 100%);
}

.theme-menu__swatch--auto span {
  display: none;
}

.theme-menu__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.theme-menu__text > span {
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ink);
}

.theme-menu__text em {
  padding: 1px 5px;
  font-size: 0.55rem;
  font-style: normal;
  font-weight: 650;
  color: var(--brand-ink);
  background: var(--brand-softer);
  border-radius: var(--radius-full);
}

.theme-menu__text small {
  margin-top: 1px;
  font-size: 0.6rem;
  line-height: 1.4;
  color: var(--faint);
}

.theme-menu__check {
  flex: none;
  color: var(--brand-ink);
}

@media (max-width: 640px) {
  .theme-menu {
    position: fixed;
    top: calc(var(--header-height) + 6px);
    right: max(12px, env(safe-area-inset-right));
    left: max(12px, env(safe-area-inset-left));
    z-index: 95;
    width: auto;
    max-height: calc(100dvh - var(--header-height) - 24px);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    overscroll-behavior: contain;
  }

  .theme-menu__option {
    min-height: 48px;
    padding: 8px;
  }
}

@media (max-width: 900px) {
  .theme-switcher {
    width: 44px;
    height: 44px;
  }
}
</style>
