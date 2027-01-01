import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import { useSwipe, type SwipeOptions } from '@/composables/useSwipe'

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

function mountSurface(options: SwipeOptions = {}) {
  const onSwipe = vi.fn()
  const onStart = vi.fn()
  const onCancel = vi.fn()
  const Harness = defineComponent({
    setup() {
      const swipe = useSwipe({ onSwipe, onStart, onCancel, ...options })
      return () =>
        h(
          'div',
          {
            class: ['surface', { 'is-swiping': swipe.swiping.value }],
            onPointerdown: swipe.onPointerDown,
            onPointermove: swipe.onPointerMove,
            onPointerup: swipe.onPointerUp,
            onPointercancel: swipe.onPointerCancel,
          },
          [
            h('div', { class: 'scroll-x' }, [h('span', { class: 'inner' }, 'horizontal row')]),
            h('button', { class: 'ignore-me', type: 'button' }, 'ignore'),
          ],
        )
    },
  })
  const wrapper = mount(Harness, { attachTo: document.body })
  return { wrapper, onSwipe, onStart, onCancel }
}

function drag(
  target: EventTarget,
  from: [number, number],
  to: [number, number],
  init: Partial<PointerEventInit> = {},
): Event[] {
  return [
    firePointer(target, 'pointerdown', from[0], from[1], init),
    firePointer(target, 'pointermove', to[0], to[1], init),
    firePointer(target, 'pointerup', to[0], to[1], init),
  ]
}

describe('useSwipe', () => {
  it('fires on a left swipe without blocking the browser default', () => {
    const { wrapper, onSwipe, onStart, onCancel } = mountSurface()
    const surface = wrapper.get('.surface').element
    const events = drag(surface, [200, 300], [120, 300])

    expect(onSwipe).toHaveBeenCalledTimes(1)
    expect(onSwipe.mock.calls[0]?.[0]).toBe('left')
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(onCancel).not.toHaveBeenCalled()
    expect(events.every((event) => !event.defaultPrevented)).toBe(true)
    expect(wrapper.get('.surface').classes()).not.toContain('is-swiping')
  })

  it('fires on a right swipe and exposes the swiping state while dragging', async () => {
    const { wrapper, onSwipe } = mountSurface()
    const surface = wrapper.get('.surface').element

    firePointer(surface, 'pointerdown', 100, 300)
    firePointer(surface, 'pointermove', 180, 305)
    await nextTick()
    expect(wrapper.get('.surface').classes()).toContain('is-swiping')
    firePointer(surface, 'pointerup', 180, 305)
    await nextTick()

    expect(onSwipe.mock.calls[0]?.[0]).toBe('right')
    expect(wrapper.get('.surface').classes()).not.toContain('is-swiping')
  })

  it('ignores movements below the threshold or dominated by a vertical scroll', () => {
    const { wrapper, onSwipe, onCancel } = mountSurface()
    const surface = wrapper.get('.surface').element

    drag(surface, [200, 300], [160, 300])
    expect(onSwipe).not.toHaveBeenCalled()

    const vertical = drag(surface, [200, 300], [230, 390])
    expect(onSwipe).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(vertical.every((event) => !event.defaultPrevented)).toBe(true)

    drag(surface, [200, 300], [270, 360])
    expect(onSwipe).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledTimes(2)
  })

  it('fires when the pointer travels far enough even without intermediate moves', () => {
    const { wrapper, onSwipe } = mountSurface()
    const surface = wrapper.get('.surface').element
    firePointer(surface, 'pointerdown', 220, 300)
    firePointer(surface, 'pointerup', 130, 304)
    expect(onSwipe).toHaveBeenCalledTimes(1)
    expect(onSwipe.mock.calls[0]?.[0]).toBe('left')
  })

  it('ignores mouse drags unless explicitly enabled', () => {
    const { wrapper, onSwipe } = mountSurface()
    const surface = wrapper.get('.surface').element
    drag(surface, [200, 300], [100, 300], { pointerType: 'mouse' })
    expect(onSwipe).not.toHaveBeenCalled()

    const mouse = mountSurface({ mouse: true })
    drag(mouse.wrapper.get('.surface').element, [200, 300], [100, 300], { pointerType: 'mouse' })
    expect(mouse.onSwipe).toHaveBeenCalledTimes(1)
    expect(mouse.onSwipe.mock.calls[0]?.[0]).toBe('left')
  })

  it('leaves horizontally scrollable descendants alone', () => {
    const { wrapper, onSwipe, onStart } = mountSurface()
    const row = wrapper.get('.scroll-x').element as HTMLElement
    row.style.overflowX = 'auto'
    Object.defineProperty(row, 'scrollWidth', { value: 480, configurable: true })
    Object.defineProperty(row, 'clientWidth', { value: 180, configurable: true })

    drag(wrapper.get('.inner').element, [200, 300], [100, 300])
    expect(onSwipe).not.toHaveBeenCalled()
    expect(onStart).not.toHaveBeenCalled()

    // The same movement on the surface itself still counts.
    drag(wrapper.get('.surface').element, [200, 300], [100, 300])
    expect(onSwipe).toHaveBeenCalledTimes(1)
  })

  it('honours shouldIgnore for custom gesture origins', () => {
    const { wrapper, onSwipe } = mountSurface({
      shouldIgnore: (target) => target instanceof Element && Boolean(target.closest('.ignore-me')),
    })
    drag(wrapper.get('.ignore-me').element, [200, 300], [100, 300])
    expect(onSwipe).not.toHaveBeenCalled()

    drag(wrapper.get('.surface').element, [200, 300], [100, 300])
    expect(onSwipe).toHaveBeenCalledTimes(1)
  })

  it('captures the pointer only once a horizontal swipe is recognised', () => {
    const { wrapper, onSwipe } = mountSurface()
    const surface = wrapper.get('.surface').element as HTMLElement
    const capture = vi.fn()
    Object.defineProperty(surface, 'setPointerCapture', { value: capture, configurable: true })

    // A tap must not capture: otherwise the follow-up click would be retargeted
    // to the swipe surface and buttons / tabs inside it would stop responding.
    firePointer(surface, 'pointerdown', 200, 300)
    expect(capture).not.toHaveBeenCalled()
    firePointer(surface, 'pointerup', 200, 300)
    expect(capture).not.toHaveBeenCalled()

    firePointer(surface, 'pointerdown', 200, 300)
    firePointer(surface, 'pointermove', 120, 300)
    expect(capture).toHaveBeenCalledWith(1)
    firePointer(surface, 'pointerup', 120, 300)
    expect(onSwipe).toHaveBeenCalledTimes(1)
  })

  it('tracks only one pointer and ignores mismatched moves and ups', () => {
    const { wrapper, onSwipe } = mountSurface()
    const surface = wrapper.get('.surface').element

    firePointer(surface, 'pointerdown', 200, 300, { pointerId: 1 })
    // A second finger is ignored while a gesture is already in flight.
    firePointer(surface, 'pointerdown', 400, 300, { pointerId: 2, isPrimary: false })
    firePointer(surface, 'pointermove', 50, 300, { pointerId: 2 })
    firePointer(surface, 'pointerup', 50, 300, { pointerId: 2 })
    expect(onSwipe).not.toHaveBeenCalled()

    firePointer(surface, 'pointermove', 120, 305, { pointerId: 1 })
    firePointer(surface, 'pointerup', 120, 305, { pointerId: 1 })
    expect(onSwipe).toHaveBeenCalledTimes(1)
    expect(onSwipe.mock.calls[0]?.[0]).toBe('left')
  })

  it('ignores secondary pointers, right clicks and pointercancel', () => {
    const { wrapper, onSwipe, onCancel } = mountSurface()
    const surface = wrapper.get('.surface').element

    drag(surface, [200, 300], [100, 300], { isPrimary: false })
    drag(surface, [200, 300], [100, 300], { button: 2 })
    expect(onSwipe).not.toHaveBeenCalled()

    firePointer(surface, 'pointerdown', 200, 300)
    firePointer(surface, 'pointermove', 120, 300)
    firePointer(surface, 'pointercancel', 120, 300)
    expect(onSwipe).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(wrapper.get('.surface').classes()).not.toContain('is-swiping')
  })

  it('cancels an in-flight gesture through the exposed cancel()', () => {
    let cancel = () => {}
    const onSwipe = vi.fn()
    const onCancel = vi.fn()
    const Harness = defineComponent({
      setup() {
        const swipe = useSwipe({ onSwipe, onCancel })
        cancel = swipe.cancel
        return () =>
          h('div', {
            class: 'surface',
            onPointerdown: swipe.onPointerDown,
            onPointermove: swipe.onPointerMove,
            onPointerup: swipe.onPointerUp,
          })
      },
    })
    const wrapper = mount(Harness, { attachTo: document.body })
    const surface = wrapper.get('.surface').element

    firePointer(surface, 'pointerdown', 200, 300)
    firePointer(surface, 'pointermove', 120, 300)
    cancel()
    firePointer(surface, 'pointerup', 120, 300)
    expect(onSwipe).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
