<script setup lang="ts">
import { X } from '@lucide/vue'

import { useToast, type ToastItem } from '@/composables/useToast'

const { toasts, dismissToast } = useToast()

function runAction(toast: ToastItem): void {
  toast.action?.run()
  dismissToast(toast.id)
}
</script>

<template>
  <Teleport to="body">
    <TransitionGroup
      name="toast"
      tag="div"
      class="toast-host"
      aria-live="polite"
      aria-atomic="false"
    >
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="[`toast--${toast.tone}`]"
        role="status"
      >
        <span class="toast__message">{{ toast.message }}</span>
        <button v-if="toast.action" type="button" class="toast__action" @click="runAction(toast)">
          {{ toast.action.label }}
        </button>
        <button
          type="button"
          class="toast__close"
          aria-label="关闭提示"
          @click="dismissToast(toast.id)"
        >
          <X :size="14" aria-hidden="true" />
        </button>
      </div>
    </TransitionGroup>
  </Teleport>
</template>

<style scoped>
.toast-host {
  position: fixed;
  bottom: calc(var(--tabbar-clearance, 0px) + 22px + env(safe-area-inset-bottom));
  left: 50%;
  z-index: 300;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  width: min(92vw, 520px);
  pointer-events: none;
  transform: translateX(-50%);
}

.toast {
  display: flex;
  gap: 10px;
  align-items: center;
  max-width: 100%;
  padding: 10px 10px 10px 16px;
  font-size: 0.82rem;
  color: var(--ink);
  pointer-events: auto;
  background: var(--surface-glass);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(16px);
}

.toast--rose {
  color: var(--rose-strong);
  background: color-mix(in srgb, var(--rose-soft) 82%, var(--surface-glass));
  border-color: color-mix(in srgb, var(--rose) 28%, var(--line));
}

.toast--success {
  color: var(--success);
  background: color-mix(in srgb, var(--success-soft) 82%, var(--surface-glass));
  border-color: color-mix(in srgb, var(--success) 25%, var(--line));
}

.toast__message {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toast__action {
  flex: none;
  padding: 4px 8px;
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--brand-ink);
  border-radius: var(--radius-xs);
}

.toast__action:hover {
  background: var(--brand-soft);
}

.toast__close {
  display: grid;
  flex: none;
  width: 24px;
  height: 24px;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
}

.toast__close:hover {
  color: var(--ink);
  background: var(--bg-subtle);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.25s var(--ease),
    transform 0.25s var(--ease);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.97);
}

@media (max-width: 640px) {
  .toast-host {
    bottom: calc(var(--tabbar-clearance, 0px) + 14px + env(safe-area-inset-bottom));
    width: 94vw;
  }

  .toast {
    justify-content: space-between;
    width: 100%;
    border-radius: var(--radius-md);
  }
}
</style>
