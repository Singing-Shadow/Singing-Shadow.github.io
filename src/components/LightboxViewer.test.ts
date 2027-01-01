import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import LightboxViewer from '@/components/LightboxViewer.vue'
import { resetSearchPaletteForTests, useSearchPalette } from '@/composables/useSearchPalette'
import { getArtwork } from '@/data/catalog'

const images = getArtwork(59)!.images

function mountLightbox(open = true, index = 0, count = 4) {
  return mount(LightboxViewer, {
    props: { open, images: images.slice(0, count), index, title: 'Charlotte' },
    attachTo: document.body,
    global: { stubs: { Teleport: true } },
  })
}

function firePointer(
  target: EventTarget,
  type: string,
  x: number,
  y: number,
  init: Partial<PointerEventInit> = {},
): Event {
  const base = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...init }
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

function swipe(
  target: EventTarget,
  from: [number, number],
  to: [number, number],
  init: Partial<PointerEventInit> = {},
): void {
  firePointer(target, 'pointerdown', from[0], from[1], init)
  firePointer(target, 'pointermove', to[0], to[1], init)
  firePointer(target, 'pointerup', to[0], to[1], init)
}

function wheel(
  target: EventTarget,
  deltaY: number,
  x = 400,
  y = 300,
  init: WheelEventInit = {},
): WheelEvent {
  const event = new WheelEvent('wheel', {
    deltaY,
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

function doubleClick(target: EventTarget, x: number, y: number): MouseEvent {
  const event = new MouseEvent('dblclick', {
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event
}

function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  window.dispatchEvent(event)
  return event
}

/** Give jsdom's zero-sized layout a deterministic 800×600 stage with an 800×600 image. */
function setMetrics(
  wrapper: { get: (selector: string) => { element: Element } },
  { vw = 800, vh = 600, cw = 800, ch = 600 } = {},
): void {
  const viewport = wrapper.get('.lightbox__image').element as HTMLElement
  const canvas = wrapper.get('.lightbox__canvas').element as HTMLElement
  Object.defineProperty(viewport, 'clientWidth', { value: vw, configurable: true })
  Object.defineProperty(viewport, 'clientHeight', { value: vh, configurable: true })
  Object.defineProperty(canvas, 'offsetWidth', { value: cw, configurable: true })
  Object.defineProperty(canvas, 'offsetHeight', { value: ch, configurable: true })
  viewport.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: vw,
      bottom: vh,
      width: vw,
      height: vh,
      toJSON: () => ({}),
    }) as DOMRect
}

function zoomText(wrapper: { get: (selector: string) => { text: () => string } }): string {
  return wrapper.get('.lightbox__zoom-value').text()
}

function canvasStyle(wrapper: {
  get: (selector: string) => { attributes: (name: string) => string | undefined }
}): string {
  return wrapper.get('.lightbox__canvas').attributes('style') ?? ''
}

describe('LightboxViewer', () => {
  beforeEach(() => resetSearchPaletteForTests())

  it('renders the current image and counter', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    expect(wrapper.text()).toContain('1 / 4')
    expect(wrapper.find('a[aria-label="在新标签页打开原图"]').attributes('href')).toContain(
      '59-1.jpg',
    )
  })

  it('moves between images with buttons and keyboard', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    await wrapper.get('button[aria-label="下一张"]').trigger('click')
    expect(wrapper.emitted('update:index')?.[0]).toEqual([1])

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    expect(wrapper.emitted('update:index')?.at(-1)).toEqual([1])
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    expect(wrapper.emitted('update:index')?.at(-1)).toEqual([3])
  })

  it('closes via the close button', async () => {
    const wrapper = mountLightbox(true, 0, 1)
    await flushPromises()
    await wrapper.get('button[aria-label="关闭大图"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('keeps the dialog accessible, locks focus and body scroll, and closes on Escape', async () => {
    const wrapper = mountLightbox()
    await flushPromises()

    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.attributes('aria-modal')).toBe('true')
    expect(dialog.attributes('aria-label')).toContain('Charlotte')
    expect(document.activeElement).toBe(wrapper.get('button[aria-label="关闭大图"]').element)
    expect(document.body.style.overflow).toBe('hidden')

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(wrapper.emitted('close')).toHaveLength(1)

    await wrapper.setProps({ open: false })
    await flushPromises()
    expect(document.body.style.overflow).toBe('')
  })

  it('zooms with the +/− buttons, shows the percentage and resets with the percentage button', async () => {
    const wrapper = mountLightbox()
    await flushPromises()

    const zoomIn = () => wrapper.get('button[aria-label="放大"]')
    const zoomOut = () => wrapper.get('button[aria-label="缩小"]')
    const reset = () => wrapper.get('.lightbox__zoom-value')

    expect(zoomText(wrapper)).toBe('100%')
    expect(zoomOut().attributes('disabled')).toBeDefined()
    expect(zoomIn().attributes('disabled')).toBeUndefined()
    expect(reset().attributes('aria-label')).toBe('重置缩放，当前 100%')

    await zoomIn().trigger('click')
    await nextTick()
    expect(zoomText(wrapper)).toBe('150%')
    expect(canvasStyle(wrapper)).toContain('scale(1.5000)')
    expect(reset().attributes('aria-label')).toBe('重置缩放，当前 150%')
    expect(zoomOut().attributes('disabled')).toBeUndefined()

    await zoomIn().trigger('click')
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')
    expect(canvasStyle(wrapper)).toContain('scale(2.0000)')
    expect(wrapper.find('.lightbox__zoom-value').classes()).toContain('is-zoomed')

    await zoomOut().trigger('click')
    await nextTick()
    expect(zoomText(wrapper)).toBe('150%')

    await reset().trigger('click')
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')
    expect(canvasStyle(wrapper)).toContain('translate3d(0.00px, 0.00px, 0) scale(1.0000)')
    expect(zoomOut().attributes('disabled')).toBeDefined()
    expect(wrapper.find('.lightbox__zoom-value').classes()).not.toContain('is-zoomed')
  })

  it('zooms with +, =, − and 0 on the keyboard and ignores browser modifier chords', async () => {
    const wrapper = mountLightbox()
    await flushPromises()

    press('+')
    await nextTick()
    expect(zoomText(wrapper)).toBe('150%')
    press('=')
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')
    press('-')
    await nextTick()
    expect(zoomText(wrapper)).toBe('150%')
    press('0')
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')

    // Ctrl/Cmd/Alt + '+' / '-' / '0' belong to the browser (zoom, reset zoom…).
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      press('+', init)
      press('-', init)
      press('0', init)
    }
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')
  })

  it('clamps the zoom range at 100% and 400%', async () => {
    const wrapper = mountLightbox()
    await flushPromises()

    for (let step = 0; step < 10; step += 1) press('+')
    await nextTick()
    expect(zoomText(wrapper)).toBe('400%')
    expect(wrapper.get('button[aria-label="放大"]').attributes('disabled')).toBeDefined()

    for (let step = 0; step < 20; step += 1) press('-')
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')
    expect(wrapper.get('button[aria-label="缩小"]').attributes('disabled')).toBeDefined()
  })

  it('zooms with the wheel around the cursor and prevents page scrolling', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    setMetrics(wrapper)
    const viewport = wrapper.get('.lightbox__image').element

    const inEvent = wheel(viewport, -100, 500, 300)
    await nextTick()
    expect(inEvent.defaultPrevented).toBe(true)
    expect(zoomText(wrapper)).toBe('120%')
    expect(canvasStyle(wrapper)).toContain('translate3d(-19.72px, 0.00px, 0) scale(1.1972)')

    const outEvent = wheel(viewport, 100, 500, 300)
    await nextTick()
    expect(outEvent.defaultPrevented).toBe(true)
    expect(zoomText(wrapper)).toBe('100%')

    // Even when already at 1×, a wheel over the image never scrolls the page.
    const clamped = wheel(viewport, 300, 400, 300)
    await nextTick()
    expect(clamped.defaultPrevented).toBe(true)
    expect(zoomText(wrapper)).toBe('100%')
  })

  it('accepts Ctrl+wheel / trackpad pinch and line-mode wheel deltas', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    const viewport = wrapper.get('.lightbox__image').element

    wheel(viewport, -100, 400, 300, { ctrlKey: true })
    await nextTick()
    expect(zoomText(wrapper)).toBe('120%')

    wheel(viewport, 0, 400, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('120%')

    const lineEvent = new WheelEvent('wheel', {
      deltaY: -3,
      deltaMode: 1,
      clientX: 400,
      clientY: 300,
      bubbles: true,
      cancelable: true,
    })
    viewport.dispatchEvent(lineEvent)
    await nextTick()
    expect(Number.parseInt(zoomText(wrapper), 10)).toBeGreaterThan(120)
    expect(lineEvent.defaultPrevented).toBe(true)
  })

  it('double click toggles 1× ↔ 2× around the clicked point', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    setMetrics(wrapper)
    const viewport = wrapper.get('.lightbox__image').element

    // Stage centre is (400, 300): clicking 100px to the right anchors the zoom there.
    const first = doubleClick(viewport, 500, 300)
    await nextTick()
    expect(first.defaultPrevented).toBe(true)
    expect(zoomText(wrapper)).toBe('200%')
    expect(canvasStyle(wrapper)).toContain('translate3d(-100.00px, 0.00px, 0) scale(2.0000)')

    doubleClick(viewport, 500, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')
    expect(canvasStyle(wrapper)).toContain('translate3d(0.00px, 0.00px, 0) scale(1.0000)')
  })

  it('double tap toggles 1× ↔ 2× on touch and ignores the follow-up synthetic dblclick', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    setMetrics(wrapper)
    const viewport = wrapper.get('.lightbox__image').element

    tap(viewport, 500, 300)
    expect(zoomText(wrapper)).toBe('100%')
    tap(viewport, 500, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')
    expect(canvasStyle(wrapper)).toContain('translate3d(-100.00px, 0.00px, 0)')

    // Some mobile browsers also fire dblclick after a double tap; it must not undo the zoom.
    doubleClick(viewport, 500, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')

    tap(viewport, 500, 300)
    tap(viewport, 500, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')
    expect(canvasStyle(wrapper)).toContain('translate3d(0.00px, 0.00px, 0) scale(1.0000)')
  })

  it('pinch-zooms with two pointers around their midpoint', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    setMetrics(wrapper)
    const viewport = wrapper.get('.lightbox__image').element

    firePointer(viewport, 'pointerdown', 300, 300, { pointerId: 1 })
    firePointer(viewport, 'pointerdown', 500, 300, { pointerId: 2, isPrimary: false })
    firePointer(viewport, 'pointermove', 700, 300, { pointerId: 2, isPrimary: false })
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')
    expect(canvasStyle(wrapper)).toContain('translate3d(100.00px, 0.00px, 0) scale(2.0000)')

    firePointer(viewport, 'pointermove', 900, 300, { pointerId: 2, isPrimary: false })
    await nextTick()
    expect(zoomText(wrapper)).toBe('300%')

    // Pinching back to (nearly) the starting distance clamps at 1× and recentres.
    firePointer(viewport, 'pointermove', 400, 300, { pointerId: 2, isPrimary: false })
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')
    expect(canvasStyle(wrapper)).toContain('translate3d(0.00px, 0.00px, 0) scale(1.0000)')

    firePointer(viewport, 'pointerup', 400, 300, { pointerId: 2, isPrimary: false })
    firePointer(viewport, 'pointerup', 300, 300, { pointerId: 1 })
    await nextTick()
    expect(wrapper.emitted('update:index')).toBeUndefined()
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('pans a zoomed image with the mouse, clamped to the image bounds', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    setMetrics(wrapper)
    const viewport = wrapper.get('.lightbox__image').element

    doubleClick(viewport, 400, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')
    expect(wrapper.get('.lightbox__image').classes()).toContain('is-zoomed')

    firePointer(viewport, 'pointerdown', 400, 300, { pointerType: 'mouse' })
    await nextTick()
    expect(wrapper.get('.lightbox__image').classes()).toContain('is-gesturing')
    firePointer(viewport, 'pointermove', 700, 350, { pointerType: 'mouse' })
    await nextTick()
    expect(canvasStyle(wrapper)).toContain('translate3d(300.00px, 50.00px, 0) scale(2.0000)')

    // 2× of an 800×600 image in an 800×600 viewport leaves 400 / 300 px of slack.
    firePointer(viewport, 'pointermove', 3000, 3000, { pointerType: 'mouse' })
    await nextTick()
    expect(canvasStyle(wrapper)).toContain('translate3d(400.00px, 300.00px, 0) scale(2.0000)')

    firePointer(viewport, 'pointermove', -3000, -3000, { pointerType: 'mouse' })
    await nextTick()
    expect(canvasStyle(wrapper)).toContain('translate3d(-400.00px, -300.00px, 0) scale(2.0000)')

    firePointer(viewport, 'pointerup', -3000, -3000, { pointerType: 'mouse' })
    await nextTick()
    expect(wrapper.get('.lightbox__image').classes()).not.toContain('is-gesturing')
    expect(wrapper.emitted('close')).toBeUndefined()
    expect(wrapper.emitted('update:index')).toBeUndefined()
  })

  it('pans instead of closing when a downward drag starts while zoomed', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    setMetrics(wrapper)
    const viewport = wrapper.get('.lightbox__image').element

    doubleClick(viewport, 400, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')

    swipe(viewport, [400, 200], [400, 320])
    await nextTick()
    expect(canvasStyle(wrapper)).toContain('translate3d(0.00px, 120.00px, 0) scale(2.0000)')
    expect(wrapper.emitted('close')).toBeUndefined()
    expect(zoomText(wrapper)).toBe('200%')

    // A horizontal drag while zoomed pans too; it must not change images.
    swipe(viewport, [500, 300], [350, 300])
    await nextTick()
    expect(wrapper.emitted('update:index')).toBeUndefined()
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('swipes left / right to change images at 1×', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    const viewport = wrapper.get('.lightbox__image').element

    swipe(viewport, [500, 300], [380, 300])
    await nextTick()
    expect(wrapper.emitted('update:index')?.[0]).toEqual([1])

    swipe(viewport, [300, 300], [420, 300])
    await nextTick()
    expect(wrapper.emitted('update:index')?.at(-1)).toEqual([3])

    // Vertical-ish and short gestures change nothing.
    swipe(viewport, [300, 200], [320, 260])
    swipe(viewport, [500, 300], [460, 300])
    await nextTick()
    expect(wrapper.emitted('update:index')).toHaveLength(2)
  })

  it('dismisses on a downward swipe at 1×, and lets a horizontal swipe win on a diagonal', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    const viewport = wrapper.get('.lightbox__image').element

    // Horizontal-leaning diagonal → next image, not dismiss.
    swipe(viewport, [500, 200], [360, 300])
    await nextTick()
    expect(wrapper.emitted('update:index')?.[0]).toEqual([1])
    expect(wrapper.emitted('close')).toBeUndefined()

    // Clear downward drag → dismiss.
    swipe(viewport, [400, 200], [400, 320])
    await nextTick()
    expect(wrapper.emitted('close')).toHaveLength(1)

    // Upward drags and short drags do not dismiss.
    swipe(viewport, [400, 400], [400, 250])
    swipe(viewport, [400, 300], [420, 320])
    await nextTick()
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('does not swipe images on a single-image work', async () => {
    const wrapper = mountLightbox(true, 0, 1)
    await flushPromises()
    const viewport = wrapper.get('.lightbox__image').element

    swipe(viewport, [500, 300], [380, 300])
    await nextTick()
    expect(wrapper.emitted('update:index')).toBeUndefined()
    expect(zoomText(wrapper)).toBe('100%')

    swipe(viewport, [400, 200], [400, 320])
    await nextTick()
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('resets zoom and translation when switching images, closing and reopening', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    setMetrics(wrapper)
    const viewport = wrapper.get('.lightbox__image').element

    doubleClick(viewport, 500, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')

    // Next image: step() resets immediately, even before the parent updates props.
    await wrapper.get('button[aria-label="下一张"]').trigger('click')
    await nextTick()
    expect(wrapper.emitted('update:index')?.[0]).toEqual([1])
    expect(zoomText(wrapper)).toBe('100%')
    expect(canvasStyle(wrapper)).toContain('translate3d(0.00px, 0.00px, 0) scale(1.0000)')

    // A prop-driven image change resets as well.
    doubleClick(viewport, 500, 300)
    await nextTick()
    expect(zoomText(wrapper)).toBe('200%')
    await wrapper.setProps({ index: 1 })
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')

    // Closing resets before the parent even hides the viewer.
    doubleClick(viewport, 500, 300)
    await nextTick()
    await wrapper.get('button[aria-label="关闭大图"]').trigger('click')
    await nextTick()
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(zoomText(wrapper)).toBe('100%')

    await wrapper.setProps({ open: false })
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(false)

    // Reopening always starts fresh.
    await wrapper.setProps({ open: true, index: 0 })
    await flushPromises()
    expect(zoomText(wrapper)).toBe('100%')
    expect(canvasStyle(wrapper)).toContain('translate3d(0.00px, 0.00px, 0) scale(1.0000)')
  })

  it('shows desktop and touch hints, including the mobile-only dismiss hint', async () => {
    const multiple = mountLightbox()
    await flushPromises()
    expect(multiple.get('.lightbox__hint--desktop').text()).toBe('← → 切换 · + − 0 缩放 · Esc 关闭')
    expect(multiple.get('.lightbox__hint--touch').text()).toBe('滑动切换 · 双击缩放 · 下滑关闭')

    const single = mountLightbox(true, 0, 1)
    await flushPromises()
    expect(single.get('.lightbox__hint--desktop').text()).toBe('+ − 0 缩放 · Esc 关闭')
    expect(single.get('.lightbox__hint--touch').text()).toBe('双击缩放 · 下滑关闭')
  })

  it('yields Escape and keyboard zoom to the search palette when it opens on top', async () => {
    const wrapper = mountLightbox()
    await flushPromises()
    const search = useSearchPalette()

    search.open()
    await flushPromises()

    // The lightbox focus trap is inactive while search is open: Escape closes search only.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(wrapper.emitted('close')).toBeUndefined()

    // The window-level zoom shortcuts are paused as well.
    press('+')
    await nextTick()
    expect(zoomText(wrapper)).toBe('100%')

    search.close()
    await flushPromises()

    press('+')
    await nextTick()
    expect(zoomText(wrapper)).toBe('150%')

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
