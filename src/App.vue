<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'

import AppFooter from '@/components/AppFooter.vue'
import AppHeader from '@/components/AppHeader.vue'
import BackToTop from '@/components/BackToTop.vue'
import MascotGuide from '@/components/MascotGuide.vue'
import SearchPalette from '@/components/SearchPalette.vue'
import ShortcutHelp from '@/components/ShortcutHelp.vue'
import ToastHost from '@/components/ToastHost.vue'
import { useSearchPalette } from '@/composables/useSearchPalette'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { hasOpenModalOverlay, useShortcuts, type ShortcutBinding } from '@/composables/useShortcuts'
import {
  cycleTheme,
  setTheme,
  THEME_LABELS,
  THEME_ORDER,
  useTheme,
  type ThemePreference,
} from '@/composables/useTheme'
import { dismissToast, pushToast } from '@/composables/useToast'

const router = useRouter()
const search = useSearchPalette()
const shortcutHelp = useShortcutHelp()
const theme = useTheme()

/** Dismisses the lightweight “g … 等待第二个键” hint once a sequence resolves. */
let pendingHint: number | null = null
function onPendingChange(prefix: string | null): void {
  if (prefix) {
    pendingHint = pushToast('g … 等待第二个键', { duration: 1400 })
    return
  }
  if (pendingHint !== null) {
    dismissToast(pendingHint)
    pendingHint = null
  }
}

function openSearch(): void {
  if (search.isOpen.value) {
    search.close()
    return
  }
  if (shortcutHelp.isOpen.value) {
    shortcutHelp.close()
    search.open()
    return
  }
  // The palette sits above the lightbox (which yields its focus trap while
  // search is open), but the download dialog is topmost and owns Escape. Hand
  // over by dismissing the download dialog first, so search never opens hidden
  // underneath it.
  const downloadDialog =
    typeof document !== 'undefined' ? document.querySelector('.download-dialog') : null
  if (downloadDialog) {
    const closeButton = downloadDialog.querySelector<HTMLButtonElement>('.download-dialog__close')
    if (!closeButton) return
    closeButton.click()
  }
  search.open()
}

function toggleHelp(): void {
  if (shortcutHelp.isOpen.value) {
    shortcutHelp.close()
    return
  }
  // `?` never opens on top of another modal: two stacked focus traps would
  // fight over Escape. Help is only reachable when nothing else is open.
  if (search.isOpen.value || hasOpenModalOverlay()) return
  shortcutHelp.open()
}

function stepTheme(direction: 1 | -1): void {
  let next: ThemePreference
  if (direction === 1) {
    next = cycleTheme()
  } else {
    const index = THEME_ORDER.indexOf(theme.preference.value)
    const previous = THEME_ORDER[(index - 1 + THEME_ORDER.length) % THEME_ORDER.length] ?? 'sakura'
    setTheme(previous)
    next = previous
  }
  pushToast(`主题：${THEME_LABELS[next]}`, { duration: 1600 })
}

function go(name: 'home' | 'gallery' | 'ranking' | 'catalog' | 'favorites' | 'about'): void {
  void router.push({ name })
}

const bindings: ShortcutBinding[] = [
  { keys: 'k', command: true, typing: true, modal: true, run: openSearch },
  { keys: '?', modal: true, run: toggleHelp },
  { keys: 'g h', run: () => go('home') },
  { keys: 'g g', run: () => go('gallery') },
  { keys: 'g r', run: () => go('ranking') },
  { keys: 'g c', run: () => go('catalog') },
  { keys: 'g f', run: () => go('favorites') },
  { keys: 'g a', run: () => go('about') },
  { keys: 't', run: () => stepTheme(1) },
  { keys: 'shift+t', run: () => stepTheme(-1) },
]

useShortcuts({ bindings, onPendingChange })
</script>

<template>
  <a class="skip-link" href="#main">跳到主要内容</a>
  <AppHeader />
  <main id="main" tabindex="-1">
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </main>
  <AppFooter />
  <SearchPalette />
  <ShortcutHelp />
  <ToastHost />
  <BackToTop />
  <MascotGuide />
</template>
