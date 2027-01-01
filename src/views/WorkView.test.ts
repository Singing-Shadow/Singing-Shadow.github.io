import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import WorkView from '@/views/WorkView.vue'
import { resetFavoritesForTests, useFavorites } from '@/composables/useFavorites'
import { resetToastsForTests, useToast } from '@/composables/useToast'
import { artworks } from '@/data/catalog'
import { mountWithRouter } from '@/test/router'

function press(
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = window,
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

function firePointer(
  target: EventTarget,
  type: string,
  x: number,
  y: number,
  init: Partial<PointerEventInit> = {},
): void {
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

function imageCount(wrapper: Awaited<ReturnType<typeof mountWithRouter>>['wrapper']): string {
  return wrapper.get('.work-stage__count').text()
}

describe('WorkView', () => {
  beforeEach(() => {
    resetFavoritesForTests()
    resetToastsForTests()
  })

  it('renders a multi-image work with metadata and related works', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/59' })
    expect(wrapper.get('.work-info__title').text()).toBe('Charlotte')
    expect(wrapper.findAll('.work-stage__thumb')).toHaveLength(4)
    expect(wrapper.text()).toContain('友利奈緒')
    expect(wrapper.findAll('.artwork-card').length).toBeGreaterThan(0)
    expect(wrapper.text()).toContain('上一幅')
    expect(wrapper.text()).toContain('下一幅')
  })

  it('opens the lightbox and download dialog', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/1' })
    await wrapper.get('.work-stage__main').trigger('click')
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(true)

    const download = wrapper.findAll('button').find((button) => button.text() === '下载')
    await download!.trigger('click')
    await flushPromises()
    expect(wrapper.find('.download-dialog').exists()).toBe(true)
  })

  it('favorites and copies a link', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/16' })
    const favorite = wrapper.get('[data-testid="favorite-button"]')
    await favorite.trigger('click')
    expect(favorite.attributes('aria-pressed')).toBe('true')

    await wrapper.get('button[aria-label="复制链接"]').trigger('click')
    await flushPromises()
    expect(navigator.clipboard.writeText).toHaveBeenCalled()
  })

  it('renders the 404 view for an unknown work', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/999' })
    expect(wrapper.find('.not-found').exists()).toBe(true)
  })

  it('shows the Pixiv publish date metadata when the source provides it', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/3' })
    const meta = wrapper.get('.work-meta').text()
    expect(meta).toContain('Pixiv 发布')
    expect(meta).toContain('2018')
    expect(meta).toContain('数据更新')
    expect(meta).toContain('2027-01-02')
  })

  it('moves to the next / previous work with j / k', async () => {
    const { router } = await mountWithRouter(WorkView, { route: '/works/59' })

    const nextEvent = press('j')
    await flushPromises()
    expect(nextEvent.defaultPrevented).toBe(true)
    expect(router.currentRoute.value.params.id).toBe('60')

    press('k')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('59')

    press('k')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('58')

    press('j')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('59')
  })

  it('never navigates past the first or the last work', async () => {
    const { router } = await mountWithRouter(WorkView, { route: '/works/1' })

    press('k')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('1')

    press('j')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('2')

    const lastId = artworks[artworks.length - 1]!.id
    const previousId = artworks[artworks.length - 2]!.id
    await router.push(`/works/${lastId}`)
    await flushPromises()
    press('j')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe(String(lastId))

    press('k')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe(String(previousId))
  })

  it('toggles favorites with f using the same state and toast copy as the button', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/59' })
    const favorites = useFavorites()
    const { toasts } = useToast()
    const favoriteButton = wrapper.get('[data-testid="favorite-button"]')
    expect(favoriteButton.attributes('aria-pressed')).toBe('false')

    press('f')
    await nextTick()
    expect(favorites.isFavorite(59)).toBe(true)
    expect(favoriteButton.attributes('aria-pressed')).toBe('true')
    expect(toasts.value.at(-1)?.message).toBe('已收藏《Charlotte》')
    expect(toasts.value.at(-1)?.tone).toBe('rose')

    press('f')
    await nextTick()
    expect(favorites.isFavorite(59)).toBe(false)
    expect(favoriteButton.attributes('aria-pressed')).toBe('false')
    expect(toasts.value.at(-1)?.message).toBe('已取消收藏《Charlotte》')
    expect(toasts.value.at(-1)?.tone).toBe('default')
  })

  it('opens the lightbox with l and the download dialog with d, pausing page shortcuts', async () => {
    const { wrapper, router } = await mountWithRouter(WorkView, { route: '/works/59' })

    press('l')
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(true)

    // Page shortcuts stay quiet while the lightbox is open.
    press('d')
    press('j')
    press('f')
    await flushPromises()
    expect(wrapper.find('.download-dialog').exists()).toBe(false)
    expect(router.currentRoute.value.params.id).toBe('59')
    expect(useFavorites().isFavorite(59)).toBe(false)

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    )
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(false)

    press('d')
    await flushPromises()
    expect(wrapper.find('.download-dialog').exists()).toBe(true)

    // …and while the download dialog owns the screen.
    press('j')
    press('l')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('59')
    expect(wrapper.find('.lightbox').exists()).toBe(false)
  })

  it('steps through images with [ / ] (wrapping) and keeps arrow-key behaviour', async () => {
    const { wrapper, router } = await mountWithRouter(WorkView, { route: '/works/59' })

    press(']')
    await nextTick()
    expect(imageCount(wrapper)).toContain('2 / 4')

    press('[')
    await nextTick()
    expect(imageCount(wrapper)).toContain('1 / 4')

    press('[')
    await nextTick()
    expect(imageCount(wrapper)).toContain('4 / 4')

    // Arrow keys keep wrapping inside a multi-image work.
    press('ArrowRight')
    await nextTick()
    expect(imageCount(wrapper)).toContain('1 / 4')

    press('ArrowLeft')
    await nextTick()
    expect(imageCount(wrapper)).toContain('4 / 4')

    expect(router.currentRoute.value.params.id).toBe('59')
  })

  it('switches works with arrow keys only when the work has a single image', async () => {
    const { router } = await mountWithRouter(WorkView, { route: '/works/1' })

    press('ArrowRight')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('2')

    press('ArrowLeft')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('1')

    press('ArrowLeft')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('1')
  })

  it('ignores page shortcuts while typing or when a modifier is held', async () => {
    const { wrapper, router } = await mountWithRouter(WorkView, { route: '/works/59' })
    const input = document.createElement('input')
    document.body.appendChild(input)

    const captured = [
      press('f', {}, input),
      press('l', {}, input),
      press('d', {}, input),
      press('j', {}, input),
      press(']', {}, input),
    ]
    await flushPromises()
    expect(captured.every((event) => !event.defaultPrevented)).toBe(true)
    expect(useFavorites().isFavorite(59)).toBe(false)
    expect(wrapper.find('.lightbox').exists()).toBe(false)
    expect(wrapper.find('.download-dialog').exists()).toBe(false)
    expect(router.currentRoute.value.params.id).toBe('59')
    expect(imageCount(wrapper)).toContain('1 / 4')

    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      press('j', init)
      press('d', init)
      press(']', init)
    }
    press('j', { repeat: true })
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('59')
    expect(wrapper.find('.download-dialog').exists()).toBe(false)
    expect(imageCount(wrapper)).toContain('1 / 4')
  })

  it('swipes images, crosses work boundaries at the edges and keeps vertical scroll native', async () => {
    const { wrapper, router } = await mountWithRouter(WorkView, { route: '/works/59' })
    const stage = () => wrapper.get('.work-stage__main').element

    // Left swipe on image 1 → image 2 (no work change).
    swipe(stage(), [300, 300], [180, 300])
    await flushPromises()
    expect(imageCount(wrapper)).toContain('2 / 4')
    expect(router.currentRoute.value.params.id).toBe('59')

    // Right swipe → back to image 1, then past the first image → previous work.
    swipe(stage(), [180, 300], [300, 300])
    await flushPromises()
    expect(imageCount(wrapper)).toContain('1 / 4')

    swipe(stage(), [180, 300], [300, 300])
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('58')

    // Single-image work: a left swipe moves to the next work.
    swipe(stage(), [300, 300], [180, 300])
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('59')

    // Last image + left swipe → next work.
    await wrapper.findAll('.work-stage__thumb')[3]!.trigger('click')
    await nextTick()
    expect(imageCount(wrapper)).toContain('4 / 4')
    swipe(stage(), [300, 300], [180, 300])
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('60')

    // A vertical drag on work 60 (two images) never switches anything.
    swipe(stage(), [300, 200], [310, 340])
    await flushPromises()
    expect(imageCount(wrapper)).toContain('1 / 2')
    expect(router.currentRoute.value.params.id).toBe('60')
  })

  it('stops at the very first work when swiping right', async () => {
    const { wrapper, router } = await mountWithRouter(WorkView, { route: '/works/1' })
    swipe(wrapper.get('.work-stage__main').element, [180, 300], [300, 300])
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('1')

    swipe(wrapper.get('.work-stage__main').element, [300, 300], [180, 300])
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe('2')
  })

  it('uses mouse drags as nothing and suppresses the click after a touch swipe', async () => {
    const { wrapper } = await mountWithRouter(WorkView, { route: '/works/59' })
    const stage = () => wrapper.get('.work-stage__main').element

    // Mouse drags never count as swipes, so the following click opens the lightbox.
    swipe(stage(), [300, 300], [180, 300], { pointerType: 'mouse' })
    await flushPromises()
    expect(imageCount(wrapper)).toContain('1 / 4')
    await wrapper.get('.work-stage__main').trigger('click')
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(true)
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    )
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(false)

    // A touch swipe is immediately followed by a synthetic click; ignore it…
    swipe(stage(), [300, 300], [180, 300])
    await nextTick()
    expect(imageCount(wrapper)).toContain('2 / 4')
    await wrapper.get('.work-stage__main').trigger('click')
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(false)

    // …but genuine clicks after the short guard window still work.
    await new Promise((resolve) => setTimeout(resolve, 500))
    await wrapper.get('.work-stage__main').trigger('click')
    await flushPromises()
    expect(wrapper.find('.lightbox').exists()).toBe(true)
  })
})
