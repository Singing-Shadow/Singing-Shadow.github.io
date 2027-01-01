import { ref, type Ref } from 'vue'

export type SwipeDirection = 'left' | 'right'

export interface SwipeOptions {
  /** Minimum horizontal travel in px before a swipe fires. Default 60. */
  threshold?: number
  /** Horizontal travel must beat vertical travel by this factor. Default 1.2. */
  dominance?: number
  /** Also treat mouse drags as swipes. Off by default so mouse users keep clicks. */
  mouse?: boolean
  /** Extra opt-out: return true for gesture origins that must keep their native behaviour. */
  shouldIgnore?: (target: EventTarget | null) => boolean
  /** Called when the gesture starts on an accepted target. */
  onStart?: () => void
  /** Called with the direction once a horizontal swipe passes the threshold. */
  onSwipe?: (direction: SwipeDirection, event: PointerEvent) => void
  /** Called when a gesture is abandoned (vertical scroll, pointercancel). */
  onCancel?: () => void
}

export interface SwipeHandlers {
  onPointerDown: (event: PointerEvent) => void
  onPointerMove: (event: PointerEvent) => void
  onPointerUp: (event: PointerEvent) => void
  onPointerCancel: (event: PointerEvent) => void
}

interface SwipeState {
  active: boolean
  pointerId: number | null
  startX: number
  startY: number
  axis: 'none' | 'horizontal' | 'vertical'
  root: HTMLElement | null
}

const AXIS_LOCK_DISTANCE = 8

function isInsideHorizontalScroller(target: EventTarget | null, root: HTMLElement): boolean {
  if (typeof window === 'undefined' || !(target instanceof Element)) return false
  let node: Element | null = target
  while (node && node !== root) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node)
      const overflowX = style.overflowX || style.overflow
      if (
        (overflowX === 'auto' || overflowX === 'scroll') &&
        node.scrollWidth > node.clientWidth + 1
      ) {
        return true
      }
    }
    node = node.parentElement
  }
  return false
}

/**
 * Horizontal touch swipe detection built on Pointer Events.
 *
 * Bind the returned handlers to the swipe surface (`@pointerdown`, …) and give
 * that surface `touch-action: pan-y` so the browser keeps vertical scrolling
 * native. Vertical or diagonal gestures are abandoned without preventing the
 * default, and gestures that start inside a horizontally scrollable descendant
 * are left to that scroller.
 */
export function useSwipe(options: SwipeOptions = {}) {
  const threshold = options.threshold ?? 60
  const dominance = options.dominance ?? 1.2
  const swiping = ref(false)
  const state: SwipeState = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    axis: 'none',
    root: null,
  }

  function pointId(event: PointerEvent): number | null {
    return typeof event.pointerId === 'number' ? event.pointerId : null
  }

  function matchesPointer(event: PointerEvent): boolean {
    if (state.pointerId === null) return true
    const id = pointId(event)
    return id === null || id === state.pointerId
  }

  function reset(): void {
    state.active = false
    state.pointerId = null
    state.axis = 'none'
    state.root = null
    swiping.value = false
  }

  /**
   * Capture only once the gesture is known to be a horizontal swipe. Capturing
   * on pointerdown would retarget the follow-up `click` to the swipe surface
   * and break taps on tabs, links and buttons inside it.
   */
  function capturePointer(): void {
    try {
      state.root?.setPointerCapture?.(state.pointerId ?? 0)
    } catch {
      // Pointer capture is best-effort (and absent in jsdom).
    }
  }

  function onPointerDown(event: PointerEvent): void {
    if (state.active) return
    if (event.isPrimary === false) return
    if (event.button > 0) return
    if (event.pointerType === 'mouse' && !options.mouse) return
    if (options.shouldIgnore?.(event.target)) return

    const root = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
    if (root && isInsideHorizontalScroller(event.target, root)) return

    state.active = true
    state.pointerId = pointId(event)
    state.startX = event.clientX
    state.startY = event.clientY
    state.axis = 'none'
    state.root = root
    options.onStart?.()
  }

  function onPointerMove(event: PointerEvent): void {
    if (!state.active || !matchesPointer(event)) return
    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    if (state.axis === 'none') {
      if (Math.abs(dx) < AXIS_LOCK_DISTANCE && Math.abs(dy) < AXIS_LOCK_DISTANCE) return
      state.axis = Math.abs(dx) >= Math.abs(dy) * dominance ? 'horizontal' : 'vertical'
      if (state.axis === 'vertical') {
        // A vertical scroll is starting: get out of its way entirely.
        reset()
        options.onCancel?.()
        return
      }
      capturePointer()
    }
    swiping.value = state.axis === 'horizontal'
  }

  function finish(event: PointerEvent, cancelled: boolean): void {
    if (!state.active || !matchesPointer(event)) return
    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    const axis = state.axis
    reset()
    if (cancelled) {
      options.onCancel?.()
      return
    }
    const absX = Math.abs(dx)
    const absY = Math.abs(dy)
    const horizontal =
      absX >= threshold && absX >= absY * dominance && (axis === 'horizontal' || axis === 'none')
    if (horizontal) options.onSwipe?.(dx < 0 ? 'left' : 'right', event)
  }

  function onPointerUp(event: PointerEvent): void {
    finish(event, false)
  }

  function onPointerCancel(event: PointerEvent): void {
    finish(event, true)
  }

  return {
    swiping: swiping as Ref<boolean>,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    cancel: () => {
      if (!state.active) return
      reset()
      options.onCancel?.()
    },
  }
}
