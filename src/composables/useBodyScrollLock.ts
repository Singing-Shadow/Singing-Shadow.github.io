import { onBeforeUnmount, watch, type Ref } from 'vue'

let lockCount = 0
let previousOverflow = ''
let previousPaddingRight = ''

function acquire(): void {
  if (typeof document === 'undefined') return
  lockCount += 1
  if (lockCount > 1) return
  previousOverflow = document.body.style.overflow
  previousPaddingRight = document.body.style.paddingRight
  const scrollbar = window.innerWidth - document.documentElement.clientWidth
  document.body.style.overflow = 'hidden'
  if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`
}

function release(): void {
  if (typeof document === 'undefined') return
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount > 0) return
  document.body.style.overflow = previousOverflow
  document.body.style.paddingRight = previousPaddingRight
}

export function useBodyScrollLock(active: Ref<boolean>): void {
  let locked = false

  watch(
    active,
    (value) => {
      if (value && !locked) {
        acquire()
        locked = true
      } else if (!value && locked) {
        release()
        locked = false
      }
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    if (locked) release()
    locked = false
  })
}

export function resetScrollLockForTests(): void {
  lockCount = 0
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
    document.body.style.paddingRight = ''
  }
}
