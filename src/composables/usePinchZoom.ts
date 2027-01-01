import { computed, ref, type Ref } from 'vue'

/**
 * Zoom / pan / pinch controller for the lightbox image.
 *
 * The scale and translation are applied to an outer wrapper (`.lightbox__canvas`)
 * rather than to the artwork <img> itself, so `ArtworkImage` keeps owning its
 * own layout and loading state. Because the wrapper is transformed around its
 * centre, the pan bounds are simply half of the overflow on each axis.
 *
 * Gesture map:
 * - mouse / pen / single touch while zoomed: drag to pan (clamped to the image);
 * - two pointers: pinch to zoom around the midpoint (and pan with the midpoint);
 * - one touch while at 1×: horizontal swipe → `onSwipe`, downward swipe → `onDismiss`;
 * - double click / double tap: toggle 1× ↔ 2× around the pointer;
 * - wheel (including Ctrl+wheel and trackpad pinch): zoom around the cursor.
 *
 * When zoomed, a single-finger drag always pans — a downward drag never dismisses.
 */
export type PinchSwipeDirection = 'prev' | 'next'

export interface PinchZoomOptions {
  /** Minimum scale. Default 1 (the image is never smaller than its fitted size). */
  min?: number
  /** Maximum scale. Default 4. */
  max?: number
  /** Scale delta for buttons / `+` / `-`. Default 0.5. */
  step?: number
  /** Scale reached by double click / double tap. Default 2. */
  doubleTapScale?: number
  /** Maximum delay between the two taps of a double tap, in ms. Default 320. */
  doubleTapDelay?: number
  /** Horizontal travel in px for a swipe. Default 60. */
  swipeThreshold?: number
  /** Downward travel in px to dismiss. Default 90. */
  dismissThreshold?: number
  /** Wheel zoom factor. Default 0.0018 per pixel of deltaY. */
  wheelSensitivity?: number
  onSwipe?: (direction: PinchSwipeDirection, event: PointerEvent) => void
  onDismiss?: (event: PointerEvent) => void
}

interface Point {
  x: number
  y: number
}

interface PinchState {
  startDistance: number
  startScale: number
  startMid: Point
  startOffsetX: number
  startOffsetY: number
}

interface PanState {
  pointerId: number
  mouse: boolean
  startX: number
  startY: number
  originX: number
  originY: number
  startTime: number
  moved: boolean
}

interface SwipeState {
  pointerId: number
  startX: number
  startY: number
  startTime: number
}

const TAP_SLOP = 12
const PAN_SLOP = 6
const TAP_MAX_DURATION = 400
const DOUBLE_TAP_DISTANCE = 32
const DOUBLE_TAP_SUPPRESS_MS = 550
const SWIPE_DOMINANCE = 1.3
const DISMISS_DOMINANCE = 1.2

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function usePinchZoom(
  viewport: Ref<HTMLElement | null>,
  canvas: Ref<HTMLElement | null>,
  options: PinchZoomOptions = {},
) {
  const min = options.min ?? 1
  const max = options.max ?? 4
  const step = options.step ?? 0.5
  const doubleTapScale = options.doubleTapScale ?? 2
  const doubleTapDelay = options.doubleTapDelay ?? 320
  const swipeThreshold = options.swipeThreshold ?? 60
  const dismissThreshold = options.dismissThreshold ?? 90
  const wheelSensitivity = options.wheelSensitivity ?? 0.0018

  const scale = ref(min)
  const offsetX = ref(0)
  const offsetY = ref(0)
  const gesturing = ref(false)

  const isZoomed = computed(() => scale.value > min + 0.01)
  const percent = computed(() => Math.round(scale.value * 100))
  const canZoomIn = computed(() => scale.value < max - 0.001)
  const canZoomOut = computed(() => scale.value > min + 0.001)
  const transform = computed(
    () =>
      `translate3d(${offsetX.value.toFixed(2)}px, ${offsetY.value.toFixed(2)}px, 0) scale(${scale.value.toFixed(4)})`,
  )

  const pointers = new Map<number, Point>()
  let pinch: PinchState | null = null
  let pan: PanState | null = null
  let swipe: SwipeState | null = null
  let lastTap: { time: number; x: number; y: number } | null = null
  let suppressDblclickUntil = 0

  function pointId(event: PointerEvent): number {
    return typeof event.pointerId === 'number' ? event.pointerId : 0
  }

  function isMouse(event: PointerEvent): boolean {
    return event.pointerType === 'mouse'
  }

  function capture(id: number): void {
    try {
      viewport.value?.setPointerCapture?.(id)
    } catch {
      // Synthetic events and older browsers may not support capture.
    }
  }

  function releaseCapture(id: number): void {
    try {
      const element = viewport.value
      if (element?.hasPointerCapture?.(id)) element.releasePointerCapture?.(id)
    } catch {
      // Best effort only.
    }
  }

  function viewportCenter(): Point {
    const element = viewport.value
    if (!element) return { x: 0, y: 0 }
    const rect = element.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }

  function anchorFromClient(clientX: number, clientY: number): Point {
    const center = viewportCenter()
    return { x: clientX - center.x, y: clientY - center.y }
  }

  /**
   * Maximum translation per axis, or `null` when layout cannot be measured
   * (jsdom, display:none, …). Unmeasurable stages are left unclamped so panning
   * still works in tests and exotic embeds.
   */
  function boundsFor(nextScale: number): Point | null {
    const viewportEl = viewport.value
    const canvasEl = canvas.value
    if (!viewportEl || !canvasEl) return null
    const vw = viewportEl.clientWidth
    const vh = viewportEl.clientHeight
    const cw = canvasEl.offsetWidth
    const ch = canvasEl.offsetHeight
    if (vw <= 0 || vh <= 0 || cw <= 0 || ch <= 0) return null
    return {
      x: Math.max(0, (cw * nextScale - vw) / 2),
      y: Math.max(0, (ch * nextScale - vh) / 2),
    }
  }

  function constrain(nextScale: number, x: number, y: number): Point {
    if (nextScale <= min + 0.001) return { x: 0, y: 0 }
    const bounds = boundsFor(nextScale)
    if (!bounds) return { x, y }
    return { x: clamp(x, -bounds.x, bounds.x), y: clamp(y, -bounds.y, bounds.y) }
  }

  function commit(nextScale: number, nextX: number, nextY: number): void {
    const clamped = clamp(nextScale, min, max)
    const position = constrain(clamped, nextX, nextY)
    scale.value = clamped
    offsetX.value = position.x
    offsetY.value = position.y
  }

  /** Zoom to `nextScale`, keeping the base-image point under `anchor` in place. */
  function zoomTo(nextScale: number, anchor: Point = { x: 0, y: 0 }): void {
    const current = scale.value
    const target = clamp(nextScale, min, max)
    if (Math.abs(target - current) < 0.0001) {
      commit(target, offsetX.value, offsetY.value)
      return
    }
    const ratio = target / current
    const nextX = offsetX.value + (anchor.x - offsetX.value) * (1 - ratio)
    const nextY = offsetY.value + (anchor.y - offsetY.value) * (1 - ratio)
    commit(target, nextX, nextY)
  }

  function zoomIn(anchor?: Point): void {
    zoomTo(scale.value + step, anchor ?? { x: 0, y: 0 })
  }

  function zoomOut(anchor?: Point): void {
    zoomTo(scale.value - step, anchor ?? { x: 0, y: 0 })
  }

  function reset(): void {
    scale.value = min
    offsetX.value = 0
    offsetY.value = 0
    lastTap = null
  }

  /** Toggle 1× ↔ `doubleTapScale`, zooming around the given client point. */
  function toggleZoomAt(clientX: number, clientY: number): void {
    if (isZoomed.value) {
      reset()
      return
    }
    zoomTo(doubleTapScale, anchorFromClient(clientX, clientY))
  }

  function onWheel(event: WheelEvent): void {
    // The lightbox already locks page scroll; make sure wheel over the stage can
    // never scroll the page underneath either.
    event.preventDefault()
    if (!event.deltaY) return
    let delta = event.deltaY
    if (event.deltaMode === 1) delta *= 16
    else if (event.deltaMode === 2) delta *= 100
    const factor = Math.exp(-delta * wheelSensitivity)
    zoomTo(scale.value * factor, anchorFromClient(event.clientX, event.clientY))
  }

  function onDblclick(event: MouseEvent): void {
    if (event.defaultPrevented) return
    if (Date.now() < suppressDblclickUntil) return
    event.preventDefault()
    toggleZoomAt(event.clientX, event.clientY)
  }

  function registerTap(event: PointerEvent, startTime: number): void {
    const now = Date.now()
    if (now - startTime > TAP_MAX_DURATION) {
      lastTap = null
      return
    }
    const previous = lastTap
    lastTap = null
    if (
      previous &&
      now - previous.time <= doubleTapDelay &&
      Math.hypot(event.clientX - previous.x, event.clientY - previous.y) <= DOUBLE_TAP_DISTANCE
    ) {
      // Suppress the browser-synthesised dblclick that may follow a double tap.
      suppressDblclickUntil = now + DOUBLE_TAP_SUPPRESS_MS
      toggleZoomAt(event.clientX, event.clientY)
      return
    }
    lastTap = { time: now, x: event.clientX, y: event.clientY }
  }

  function startPinch(): void {
    const points = [...pointers.values()]
    const a = points[0]
    const b = points[1]
    if (!a || !b) return
    const center = viewportCenter()
    pinch = {
      startDistance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      startScale: scale.value,
      startMid: { x: (a.x + b.x) / 2 - center.x, y: (a.y + b.y) / 2 - center.y },
      startOffsetX: offsetX.value,
      startOffsetY: offsetY.value,
    }
    pan = null
    swipe = null
    lastTap = null
    gesturing.value = true
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.defaultPrevented) return
    if (event.button > 0) return
    const id = pointId(event)
    pointers.set(id, { x: event.clientX, y: event.clientY })
    capture(id)
    if (pointers.size === 1) {
      if (isZoomed.value) {
        pan = {
          pointerId: id,
          mouse: isMouse(event),
          startX: event.clientX,
          startY: event.clientY,
          originX: offsetX.value,
          originY: offsetY.value,
          startTime: Date.now(),
          moved: false,
        }
        gesturing.value = true
      } else if (!isMouse(event)) {
        swipe = {
          pointerId: id,
          startX: event.clientX,
          startY: event.clientY,
          startTime: Date.now(),
        }
      }
    } else if (pointers.size === 2) {
      startPinch()
    }
  }

  function onPointerMove(event: PointerEvent): void {
    const id = pointId(event)
    const point = pointers.get(id)
    if (!point) return
    point.x = event.clientX
    point.y = event.clientY

    if (pinch && pointers.size >= 2) {
      const points = [...pointers.values()]
      const a = points[0]
      const b = points[1]
      if (!a || !b) return
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      const nextScale = clamp(pinch.startScale * (distance / pinch.startDistance), min, max)
      const ratio = nextScale / pinch.startScale
      const center = viewportCenter()
      const mid = { x: (a.x + b.x) / 2 - center.x, y: (a.y + b.y) / 2 - center.y }
      // Keep the base-image point that started under the fingers under the
      // current midpoint, and pan with the midpoint for free.
      const nextX = mid.x - (pinch.startMid.x - pinch.startOffsetX) * ratio
      const nextY = mid.y - (pinch.startMid.y - pinch.startOffsetY) * ratio
      commit(nextScale, nextX, nextY)
      return
    }

    if (pan && pan.pointerId === id) {
      const dx = event.clientX - pan.startX
      const dy = event.clientY - pan.startY
      if (Math.hypot(dx, dy) > PAN_SLOP) pan.moved = true
      const position = constrain(scale.value, pan.originX + dx, pan.originY + dy)
      offsetX.value = position.x
      offsetY.value = position.y
    }
  }

  function finishPointer(event: PointerEvent, cancelled: boolean): void {
    const id = pointId(event)
    if (!pointers.has(id)) return
    pointers.delete(id)
    releaseCapture(id)

    if (pinch) {
      if (pointers.size < 2) {
        pinch = null
        lastTap = null
        if (pointers.size === 0) gesturing.value = false
      }
      return
    }

    if (pan && pan.pointerId === id) {
      const gesture = pan
      pan = null
      gesturing.value = false
      if (cancelled) {
        lastTap = null
        return
      }
      if (gesture.moved) {
        lastTap = null
        suppressDblclickUntil = Date.now() + DOUBLE_TAP_SUPPRESS_MS
      } else {
        // A tap is not a pan: restore the exact position before counting it.
        offsetX.value = gesture.originX
        offsetY.value = gesture.originY
        if (!gesture.mouse) registerTap(event, gesture.startTime)
      }
      return
    }

    if (swipe && swipe.pointerId === id) {
      const gesture = swipe
      swipe = null
      if (cancelled) {
        lastTap = null
        return
      }
      const dx = event.clientX - gesture.startX
      const dy = event.clientY - gesture.startY
      const absX = Math.abs(dx)
      const absY = Math.abs(dy)

      if (absX >= swipeThreshold && absX >= absY * SWIPE_DOMINANCE) {
        lastTap = null
        suppressDblclickUntil = Date.now() + DOUBLE_TAP_SUPPRESS_MS
        options.onSwipe?.(dx < 0 ? 'next' : 'prev', event)
        return
      }
      if (dy >= dismissThreshold && dy >= absX * DISMISS_DOMINANCE) {
        lastTap = null
        suppressDblclickUntil = Date.now() + DOUBLE_TAP_SUPPRESS_MS
        options.onDismiss?.(event)
        return
      }
      if (absX <= TAP_SLOP && absY <= TAP_SLOP) registerTap(event, gesture.startTime)
      else lastTap = null
      return
    }

    // The last finger of a pinch left the glass: let the transform animate again.
    if (pointers.size === 0) gesturing.value = false
  }

  function onPointerUp(event: PointerEvent): void {
    finishPointer(event, false)
  }

  function onPointerCancel(event: PointerEvent): void {
    finishPointer(event, true)
  }

  return {
    scale,
    offsetX,
    offsetY,
    isZoomed,
    percent,
    canZoomIn,
    canZoomOut,
    transform,
    gesturing,
    zoomIn,
    zoomOut,
    zoomTo,
    reset,
    toggleZoomAt,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onWheel,
    onDblclick,
  }
}
