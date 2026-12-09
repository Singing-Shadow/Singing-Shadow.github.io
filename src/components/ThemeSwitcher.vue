<script setup lang="ts">
import { Check, Cherry, Monitor, Moon, Sun } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import {
  THEME_DESCRIPTIONS,
  THEME_LABELS,
  THEME_ORDER,
  useTheme,
  type ThemePreference,
} from '@/composables/useTheme'

const { preference, setTheme } = useTheme()
const root = ref<HTMLElement | null>(null)
const open = ref(false)

const icons: Record<ThemePreference, typeof Sun> = {
  light: Sun,
  dark: Moon,
  sakura: Cherry,
  system: Monitor,
}

const currentIcon = computed(() => icons[preference.value])
const currentLabel = computed(() => `主题：${THEME_LABELS[preference.value]}`)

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
      <component :is="currentIcon" :size="18" :stroke-width="1.8" aria-hidden="true" />
    </button>

    <Transition name="fade">
      <div v-if="open" class="theme-menu" role="menu" aria-label="选择主题">
        <p class="theme-menu__title">界面主题</p>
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
          <span class="theme-menu__icon" aria-hidden="true">
            <component :is="icons[theme]" :size="16" />
          </span>
          <span class="theme-menu__text">
            <span>{{ THEME_LABELS[theme] }}</span>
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
  width: 238px;
  padding: 8px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}

.theme-menu__title {
  padding: 4px 8px 7px;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--faint);
  text-transform: uppercase;
}

.theme-menu__option {
  display: flex;
  gap: 9px;
  align-items: center;
  width: 100%;
  padding: 8px;
  text-align: left;
  border-radius: var(--radius-sm);
  transition: background-color 0.15s var(--ease);
}

.theme-menu__option:hover,
.theme-menu__option.is-active {
  background: var(--bg-subtle);
}

.theme-menu__icon {
  display: grid;
  flex: none;
  width: 28px;
  height: 28px;
  color: var(--brand-ink);
  background: var(--brand-softer);
  border-radius: 50%;
  place-items: center;
}

.theme-menu__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.theme-menu__text span {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ink);
}

.theme-menu__text small {
  margin-top: 1px;
  font-size: 0.62rem;
  line-height: 1.4;
  color: var(--faint);
}

.theme-menu__check {
  flex: none;
  color: var(--brand-ink);
}

.theme-menu__option:nth-child(2) .theme-menu__icon {
  color: var(--rose-strong);
  background: var(--rose-soft);
}

@media (max-width: 640px) {
  .theme-menu {
    right: -48px;
    width: 228px;
  }
}
</style>
