<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'
import { computed } from 'vue'

import { THEME_LABELS, useTheme } from '@/composables/useTheme'

const { preference, cycleTheme } = useTheme()

const icon = computed(() => {
  if (preference.value === 'dark') return Moon
  if (preference.value === 'light') return Sun
  return Monitor
})

const label = computed(() => `主题：${THEME_LABELS[preference.value]}，点击切换`)
</script>

<template>
  <button
    type="button"
    class="theme-switcher"
    :title="label"
    :aria-label="label"
    @click="cycleTheme"
  >
    <component :is="icon" :size="18" :stroke-width="1.8" aria-hidden="true" />
  </button>
</template>

<style scoped>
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

.theme-switcher:hover {
  color: var(--ink);
  background: var(--bg-subtle);
  border-color: var(--line);
}
</style>
