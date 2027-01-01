import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import { usePinchZoom, type PinchZoomOptions } from '@/composables/usePinchZoom'

function firePointer(
  target: EventTarget,
  type: string,
  x: number,
  y: number,
  init: Partial<PointerEventInit> = {},
): Event {
  const base = {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    ...init,
  }
  let event: Event
  if (typeof PointerEvent === 'function') {
    event = new PointerEvent(type, {
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      ...base,
    })
  } else {
    event = new MouseEvent(type, base)
    Object.defineProperties(event, {
      pointerId: { value: init.pointerId ?? 1 },
      pointerType: { value: init.pointerType ?? 'touch' },
      isPrimary: { value: init.isPrimary ?? true },
    })
  }
  target.dispatchEvent(event)
  return event
}

function tap(
  target: EventTarget,
  x: number,
  y: number,
  init: Partial<PointerEventInit> = {},
): void {
  firePointer(target, 'pointerdown', x, y, init)
  firePointer(target, 'pointerup', x, y, init)
}

function wheel(target: EventTarget, deltaY: number, x = 400, y = 300): WheelEvent {
  const event = new WheelEvent('wheel', {
    deltaY,
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

function mountStage(options: PinchZoomOptions = {}) {
  const onSwipe = vi.fn()
  const onDismiss = vi.fn()
  let zoom!: ReturnType<typeof usePinchZoom>
  const Harness = defineComponent({
    setup() {
      const viewport = ref<HTMLElement | null>(null)
      const canvas = ref<HTMLElement | null>(null)
      zoom = usePinchZoom(viewport, canvas, { onSwipe, onDismiss, ...options })
      return () =>
        h(
          'div',
          {
            class: 'viewport',
            ref: viewport,
            onPointerdown: zoom.onPointerDown,
            onPointermove: zoom.onPointerMove,
            onPointerup: zoom.onPointerUp,
            onPointercancel: zoom.onPointerCancel,
            onWheel: zoom.onWheel,
            onDblclick: zoom.onDblclick,
          },
          [
            h(
              'div',
              { class: 'canvas', ref: canvas, style: { transform: zoom.transform.value } },
              'art',
            ),
          ],
        )
    },
  })
  const wrapper = mount(Harness, { attachTo: document.body })
  const viewportEl = wrapper.get('.viewport').element as HTMLElement
  const canvasEl = wrapper.get('.canvas').element as HTMLElement
  // A deterministic 800×600 stage showing an 800×600 image at 1×.
  Object.defineProperty(viewportEl, 'clientWidth', { value: 800, configurable: true })
  Object.defineProperty(viewportEl, 'clientHeight', { value: 600, configurable: true })
  Object.defineProperty(canvasEl, 'offsetWidth', { value: 800, configurable: true })
  Object.defineProperty(canvasEl, 'offsetHeight', { value: 600, configurable: true })
  viewportEl.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      width: 800,
      height: 600,
      toJSON: () => ({}),
    }) as DOMRect
  return { wrapper, zoom, viewportEl, canvasEl, onSwipe, onDismiss }
}

describe('usePinchZoom', () => {
  it('starts at 1× and zooms in, out and back to reset', () => {
    const { zoom, canvasEl } = mountStage()
    expect(zoom.scale.value).toBe(1)
    expect(zoom.isZoomed.value).toBe(false)
    expect(zoom.percent.value).toBe(100)
    expect(zoom.canZoomIn.value).toBe(true)
    expect(zoom.canZoomOut.value).toBe(false)
    expect(zoom.transform.value).toBe('translate3d(0.00px, 0.00px, 0) scale(1.0000)')
    expect(canvasEl.style.transform).toBe('translate3d(0.00px, 0.00px, 0) scale(1.0000)')

    zoom.zoomIn()
    expect(zoom.scale.value).toBe(1.5)
    expect(zoom.percent.value).toBe(150)
    expect(zoom.isZoomed.value).toBe(true)
    expect(zoom.canZoomOut.value).toBe(true)

    zoom.zoomIn()
    zoom.zoomIn()
    zoom.zoomIn()
    zoom.zoomIn()
    zoom.zoomIn()
    zoom.zoomIn()
    expect(zoom.scale.value).toBe(4)
    expect(zoom.canZoomIn.value).toBe(false)

    zoom.zoomOut()
    expect(zoom.scale.value).toBe(3.5)
    zoom.reset()
    expect(zoom.scale.value).toBe(1)
    expect(zoom.offsetX.value).toBe(0)
    expect(zoom.canZoomOut.value).toBe(false)

    zoom.zoomOut()
    expect(zoom.scale.value).toBe(1)
  })

  it('reflects the transform on the canvas element', async () => {
    const { zoom, canvasEl } = mountStage()
    zoom.zoomIn()
    await nextTick()
    expect(canvasEl.style.transform).toBe('translate3d(0.00px, 0.00px, 0) scale(1.5000)')
  })

  it('double click toggles 1× ↔ 2× around the clicked point', () => {
    const { zoom, viewportEl } = mountStage()
    // Viewport centre is (400, 300); clicking (500, 300) is 100px to the right.
    const first = new MouseEvent('dblclick', {
      clientX: 500,
      clientY: 300,
      bubbles: true,
      cancelable: true,
    })
    viewportEl.dispatchEvent(first)
    expect(first.defaultPrevented).toBe(true)
    expect(zoom.scale.value).toBe(2)
    expect(zoom.offsetX.value).toBe(-100)
    expect(zoom.offsetY.value).toBe(0)

    const second = new MouseEvent('dblclick', {
      clientX: 500,
      clientY: 300,
      bubbles: true,
      cancelable: true,
    })
    viewportEl.dispatchEvent(second)
    expect(zoom.scale.value).toBe(1)
    expect(zoom.offsetX.value).toBe(0)
    expect(zoom.offsetY.value).toBe(0)
  })

  it('zooms with the wheel around the cursor and always prevents page scroll', () => {
    const { zoom, viewportEl } = mountStage()
    const zoomIn = wheel(viewportEl, -100, 500, 300)
    expect(zoomIn.defaultPrevented).toBe(true)
    expect(zoom.scale.value).toBeGreaterThan(1)
    expect(zoom.scale.value).toBeLessThan(1.4)
    // Anchored at (100, 0) relative to the centre, so the image shifts left.
    expect(zoom.offsetX.value).toBeLessThan(0)
    expect(zoom.offsetY.value).toBe(0)

    const base = zoom.scale.value
    wheel(viewportEl, 100, 500, 300)
    expect(zoom.scale.value).toBeCloseTo(base * Math.exp(-100 * 0.0018), 5)

    const zoomOut = wheel(viewportEl, 5000, 400, 300)
    expect(zoomOut.defaultPrevented).toBe(true)
    expect(zoom.scale.value).toBe(1)
    expect(zoom.offsetX.value).toBe(0)
    expect(zoom.transform.value).toContain('scale(1.0000)')
  })

  it('supports Ctrl+wheel, line-mode wheel deltas and zero deltas', () => {
    const { zoom, viewportEl } = mountStage()
    expect(wheel(viewportEl, 0).defaultPrevented).toBe(true)
    expect(zoom.scale.value).toBe(1)

    const event = new WheelEvent('wheel', {
      deltaY: -3,
      deltaMode: 1,
      ctrlKey: true,
      clientX: 400,
      clientY: 300,
      bubbles: true,
      cancelable: true,
    })
    viewportEl.dispatchEvent(event)
    // 3 lines ≈ 48px → exp(48 * 0.0018) ≈ 1.09
    expect(zoom.scale.value).toBeGreaterThan(1.05)
    expect(zoom.scale.value).toBeLessThan(1.15)
  })

  it('pinch-zooms around the midpoint and pans with it', () => {
    const { zoom, viewportEl, onSwipe, onDismiss } = mountStage()
    firePointer(viewportEl, 'pointerdown', 300, 300, { pointerId: 1 })
    firePointer(viewportEl, 'pointerdown', 500, 300, { pointerId: 2, isPrimary: false })
    expect(zoom.gesturing.value).toBe(true)

    // Spread from 200px to 400px apart around the centre → 2×.
    firePointer(viewportEl, 'pointermove', 700, 300, { pointerId: 2, isPrimary: false })
    expect(zoom.scale.value).toBeCloseTo(2, 5)
    expect(zoom.offsetX.value).toBeCloseTo(100, 5)
    expect(zoom.offsetY.value).toBeCloseTo(0, 5)

    // Spreading further zooms more (3×) and keeps following the midpoint.
    firePointer(viewportEl, 'pointermove', 900, 300, { pointerId: 2, isPrimary: false })
    expect(zoom.scale.value).toBeCloseTo(3, 5)
    expect(zoom.offsetX.value).toBeCloseTo(200, 5)

    // Pinching back below 1× clamps at 1× and recentres.
    firePointer(viewportEl, 'pointermove', 400, 300, { pointerId: 2, isPrimary: false })
    expect(zoom.scale.value).toBe(1)
    expect(zoom.offsetX.value).toBe(0)
    expect(zoom.offsetY.value).toBe(0)

    firePointer(viewportEl, 'pointerup', 400, 300, { pointerId: 2, isPrimary: false })
    expect(zoom.gesturing.value).toBe(true)
    firePointer(viewportEl, 'pointerup', 300, 300, { pointerId: 1 })
    expect(zoom.gesturing.value).toBe(false)
    expect(onSwipe).not.toHaveBeenCalled()
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('pans a zoomed image with the mouse and clamps to the image bounds', () => {
    const { zoom, viewportEl, onSwipe } = mountStage()
    zoom.zoomTo(2)

    firePointer(viewportEl, 'pointerdown', 400, 300, { pointerType: 'mouse' })
    expect(zoom.gesturing.value).toBe(true)
    firePointer(viewportEl, 'pointermove', 700, 350, { pointerType: 'mouse' })
    expect(zoom.offsetX.value).toBe(300)
    expect(zoom.offsetY.value).toBe(50)

    // 2× of an 800×600 image in an 800×600 stage → ±400 / ±300 of slack.
    firePointer(viewportEl, 'pointermove', 3000, 3000, { pointerType: 'mouse' })
    expect(zoom.offsetX.value).toBe(400)
    expect(zoom.offsetY.value).toBe(300)

    firePointer(viewportEl, 'pointermove', -3000, -3000, { pointerType: 'mouse' })
    expect(zoom.offsetX.value).toBe(-400)
    expect(zoom.offsetY.value).toBe(-300)

    firePointer(viewportEl, 'pointerup', -3000, -3000, { pointerType: 'mouse' })
    expect(zoom.gesturing.value).toBe(false)
    // Mouse drags never turn into swipe / dismiss gestures.
    expect(onSwipe).not.toHaveBeenCalled()
  })

  it('pans instead of dismissing when zoomed, and never swipes while zoomed', () => {
    const { zoom, viewportEl, onSwipe, onDismiss } = mountStage()
    zoom.zoomTo(2)

    firePointer(viewportEl, 'pointerdown', 400, 200)
    firePointer(viewportEl, 'pointermove', 400, 320)
    firePointer(viewportEl, 'pointerup', 400, 320)
    expect(zoom.offsetY.value).toBeCloseTo(120, 5)
    expect(onDismiss).not.toHaveBeenCalled()

    firePointer(viewportEl, 'pointerdown', 600, 300)
    firePointer(viewportEl, 'pointermove', 350, 300)
    firePointer(viewportEl, 'pointerup', 350, 300)
    expect(onSwipe).not.toHaveBeenCalled()
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('swipes horizontally at 1× and dismisses on a downward swipe', () => {
    const { zoom, viewportEl, onSwipe, onDismiss } = mountStage()

    firePointer(viewportEl, 'pointerdown', 500, 300)
    firePointer(viewportEl, 'pointermove', 380, 300)
    firePointer(viewportEl, 'pointerup', 380, 300)
    expect(onSwipe).toHaveBeenCalledTimes(1)
    expect(onSwipe.mock.calls[0]?.[0]).toBe('next')
    expect(zoom.scale.value).toBe(1)

    firePointer(viewportEl, 'pointerdown', 300, 300)
    firePointer(viewportEl, 'pointermove', 420, 300)
    firePointer(viewportEl, 'pointerup', 420, 300)
    expect(onSwipe.mock.calls[1]?.[0]).toBe('prev')

    firePointer(viewportEl, 'pointerdown', 400, 200)
    firePointer(viewportEl, 'pointermove', 400, 320)
    firePointer(viewportEl, 'pointerup', 400, 320)
    expect(onDismiss).toHaveBeenCalledTimes(1)

    // Short movements and upward drags do nothing.
    firePointer(viewportEl, 'pointerdown', 400, 400)
    firePointer(viewportEl, 'pointermove', 420, 410)
    firePointer(viewportEl, 'pointerup', 420, 410)
    firePointer(viewportEl, 'pointerdown', 400, 400)
    firePointer(viewportEl, 'pointermove', 400, 250)
    firePointer(viewportEl, 'pointerup', 400, 250)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(onSwipe).toHaveBeenCalledTimes(2)
  })

  it('prefers a horizontal swipe over dismiss on a diagonal gesture', () => {
    const { viewportEl, onSwipe, onDismiss } = mountStage()
    firePointer(viewportEl, 'pointerdown', 500, 200)
    firePointer(viewportEl, 'pointermove', 360, 300)
    firePointer(viewportEl, 'pointerup', 360, 300)
    expect(onSwipe).toHaveBeenCalledTimes(1)
    expect(onSwipe.mock.calls[0]?.[0]).toBe('next')
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('double tap toggles 1× ↔ 2× on touch and suppresses the synthetic dblclick', () => {
    const { zoom, viewportEl } = mountStage()
    tap(viewportEl, 500, 300)
    expect(zoom.scale.value).toBe(1)
    tap(viewportEl, 500, 300)
    expect(zoom.scale.value).toBe(2)
    expect(zoom.offsetX.value).toBe(-100)

    // A browser-synthesised dblclick right after the double tap must not undo it.
    viewportEl.dispatchEvent(
      new MouseEvent('dblclick', { clientX: 500, clientY: 300, bubbles: true, cancelable: true }),
    )
    expect(zoom.scale.value).toBe(2)

    tap(viewportEl, 500, 300)
    tap(viewportEl, 500, 300)
    expect(zoom.scale.value).toBe(1)
    expect(zoom.offsetX.value).toBe(0)
  })

  it('ignores taps that are far apart or too slow to be a double tap', () => {
    vi.useFakeTimers()
    try {
      const { zoom, viewportEl } = mountStage()
      tap(viewportEl, 100, 100)
      tap(viewportEl, 400, 500)
      expect(zoom.scale.value).toBe(1)

      tap(viewportEl, 400, 300)
      vi.advanceTimersByTime(500)
      tap(viewportEl, 400, 300)
      expect(zoom.scale.value).toBe(1)
      // A fresh pair still works.
      tap(viewportEl, 400, 300)
      tap(viewportEl, 400, 300)
      expect(zoom.scale.value).toBe(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('ignores right-button mouse presses and pointercancel', () => {
    const { zoom, viewportEl, onSwipe, onDismiss } = mountStage()
    firePointer(viewportEl, 'pointerdown', 500, 300, { button: 2, pointerType: 'mouse' })
    firePointer(viewportEl, 'pointermove', 300, 300, { button: 2, pointerType: 'mouse' })
    firePointer(viewportEl, 'pointerup', 300, 300, { button: 2, pointerType: 'mouse' })
    expect(zoom.scale.value).toBe(1)
    expect(onSwipe).not.toHaveBeenCalled()

    firePointer(viewportEl, 'pointerdown', 500, 200)
    firePointer(viewportEl, 'pointermove', 500, 330)
    firePointer(viewportEl, 'pointercancel', 500, 330)
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('recentres when the viewport cannot be measured', () => {
    const { zoom, viewportEl } = mountStage()
    Object.defineProperty(viewportEl, 'clientWidth', { value: 0, configurable: true })
    Object.defineProperty(viewportEl, 'clientHeight', { value: 0, configurable: true })
    zoom.zoomIn()
    zoom.zoomOut()
    expect(zoom.scale.value).toBe(1)
    expect(zoom.offsetX.value).toBe(0)
    expect(zoom.offsetY.value).toBe(0)
  })
})
