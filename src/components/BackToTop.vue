<script setup lang="ts">
import { ArrowUp } from '@lucide/vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'

const visible = ref(false)

function onScroll(): void {
  visible.value = window.scrollY > 720
}

function toTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <Transition name="fade">
    <button
      v-if="visible"
      type="button"
      class="back-to-top"
      aria-label="回到顶部"
      title="回到顶部"
      @click="toTop"
    >
      <ArrowUp :size="18" aria-hidden="true" />
    </button>
  </Transition>
</template>

<style scoped>
.back-to-top {
  position: fixed;
  right: max(20px, env(safe-area-inset-right));
  bottom: max(24px, env(safe-area-inset-bottom));
  z-index: 40;
  display: grid;
  width: 44px;
  height: 44px;
  color: var(--ink-2);
  background: var(--surface-glass);
  border: 1px solid var(--line);
  border-radius: 50%;
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(12px);
  place-items: center;
  transition:
    color 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.back-to-top:hover {
  color: var(--brand-ink);
  transform: translateY(-2px);
}

@media (max-width: 900px) {
  .back-to-top {
    right: max(14px, env(safe-area-inset-right));
    bottom: calc(var(--tabbar-clearance, 0px) + 14px + env(safe-area-inset-bottom));
    width: 46px;
    height: 46px;
  }
}
</style>
