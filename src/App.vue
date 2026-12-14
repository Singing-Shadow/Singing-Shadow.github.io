<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { RouterView } from 'vue-router'

import AppFooter from '@/components/AppFooter.vue'
import AppHeader from '@/components/AppHeader.vue'
import BackToTop from '@/components/BackToTop.vue'
import MascotGuide from '@/components/MascotGuide.vue'
import SearchPalette from '@/components/SearchPalette.vue'
import ToastHost from '@/components/ToastHost.vue'
import { useSearchPalette } from '@/composables/useSearchPalette'

const search = useSearchPalette()
const isMac = computed(
  () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform),
)

function onKeydown(event: KeyboardEvent): void {
  const modifier = isMac.value ? event.metaKey : event.ctrlKey
  if (modifier && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    search.toggle()
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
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
  <ToastHost />
  <BackToTop />
  <MascotGuide />
</template>
