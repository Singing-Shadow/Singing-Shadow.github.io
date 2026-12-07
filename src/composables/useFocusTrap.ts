import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue'

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useFocusTrap(
  container: Ref<HTMLElement | null>,
  active: Ref<boolean>,
  onEscape?: () => void,
): void {
  let restoreTarget: HTMLElement | null = null
  let listening = false

  function focusables(): HTMLElement[] {
    if (!container.value) return []
    return Array.from(container.value.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (element) => element.offsetParent !== null || element === document.activeElement,
    )
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      onEscape?.()
      return
    }
    if (event.key !== 'Tab') return

    const elements = focusables()
    if (elements.length === 0) {
      event.preventDefault()
      container.value?.focus()
      return
    }

    const first = elements[0] as HTMLElement
    const last = elements[elements.length - 1] as HTMLElement
    const current = document.activeElement

    if (event.shiftKey && (current === first || !container.value?.contains(current))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && current === last) {
      event.preventDefault()
      first.focus()
    }
  }

  function activate(): void {
    if (listening) return
    listening = true
    restoreTarget = document.activeElement as HTMLElement | null
    document.addEventListener('keydown', onKeydown)
    void nextTick(() => {
      const preferred = container.value?.querySelector<HTMLElement>('[data-autofocus]')
      const target = preferred ?? focusables()[0] ?? container.value
      target?.focus()
    })
  }

  function deactivate(): void {
    if (!listening) return
    listening = false
    document.removeEventListener('keydown', onKeydown)
    restoreTarget?.focus?.()
    restoreTarget = null
  }

  watch(active, (value) => (value ? activate() : deactivate()), { immediate: true })
  onBeforeUnmount(deactivate)
}
