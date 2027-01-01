import { nextTick, ref } from 'vue'

/**
 * Shared open state for the shortcut & gesture help overlay.
 *
 * Both the global `?` shortcut (App.vue), the footer trigger button and the
 * overlay itself read from this single module-level state, so they can never
 * drift apart.
 */
const isOpen = ref(false)
let triggerElement: HTMLElement | null = null

export function useShortcutHelp() {
  /** Open the help overlay, remembering the element that should regain focus. */
  function open(trigger?: HTMLElement | null): void {
    if (trigger) triggerElement = trigger
    isOpen.value = true
  }

  function close(): void {
    if (!isOpen.value) return
    isOpen.value = false
    const trigger = triggerElement
    triggerElement = null
    if (trigger && typeof trigger.focus === 'function') {
      // Wait for the focus trap to deactivate, then hand focus back to the
      // button that opened the overlay (e.g. the footer shortcut button).
      void nextTick(() => trigger.focus())
    }
  }

  function toggle(trigger?: HTMLElement | null): void {
    if (isOpen.value) close()
    else open(trigger)
  }

  return { isOpen, open, close, toggle }
}

export function resetShortcutHelpForTests(): void {
  isOpen.value = false
  triggerElement = null
}
