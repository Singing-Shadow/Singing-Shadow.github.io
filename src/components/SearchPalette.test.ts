import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import SearchPalette from '@/components/SearchPalette.vue'
import { resetSearchPaletteForTests, useSearchPalette } from '@/composables/useSearchPalette'
import { mountWithRouter } from '@/test/router'

describe('SearchPalette', () => {
  beforeEach(() => resetSearchPaletteForTests())

  it('shows suggestions, recent searches and hot tags', async () => {
    const palette = useSearchPalette()
    palette.remember('Arcaea')
    palette.open()
    const { wrapper } = await mountWithRouter(SearchPalette)
    expect(wrapper.text()).toContain('最近搜索')
    expect(wrapper.text()).toContain('Arcaea')
    expect(wrapper.findAll('.palette__recent')).toHaveLength(1)
    expect(wrapper.text()).toContain('热门标签')
    expect(wrapper.text()).toContain('热门作者')
  })

  it('filters results through scope tabs', async () => {
    const palette = useSearchPalette()
    palette.open('MiyU')
    const { wrapper } = await mountWithRouter(SearchPalette)
    await flushPromises()
    const authorScope = wrapper
      .findAll('.palette__scope')
      .find((item) => item.text().includes('作者'))
    await authorScope!.trigger('click')
    await flushPromises()
    const items = wrapper.findAll('.palette__item')
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((item) => item.get('.palette__kind').text() === '作者')).toBe(true)
  })

  it('clears the query with the clear button', async () => {
    const palette = useSearchPalette()
    palette.open('MiyU')
    const { wrapper } = await mountWithRouter(SearchPalette)
    await wrapper.get('.palette__clear').trigger('click')
    await flushPromises()
    expect(palette.query.value).toBe('')
    expect(wrapper.text()).toContain('热门标签')
  })

  it('searches works and navigates to a result', async () => {
    const palette = useSearchPalette()
    palette.open('MiyU')
    const { wrapper, router } = await mountWithRouter(SearchPalette)
    const input = wrapper.get('input[type="search"]')
    expect((input.element as HTMLInputElement).value).toBe('MiyU')
    await flushPromises()
    const items = wrapper.findAll('.palette__item')
    expect(items.length).toBeGreaterThan(0)
    const authorItem = items.find((item) => item.get('.palette__kind').text() === '作者')
    expect(authorItem).toBeDefined()
    await authorItem!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('author')
  })

  it('navigates with arrow keys and enter', async () => {
    const palette = useSearchPalette()
    palette.open('Arcaea')
    const { wrapper, router } = await mountWithRouter(SearchPalette)
    const input = wrapper.get('input[type="search"]')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(['work', 'author', 'series', 'gallery']).toContain(router.currentRoute.value.name)
  })

  it('falls back to the full gallery search', async () => {
    const palette = useSearchPalette()
    palette.open('a-very-unlikely-query')
    const { wrapper, router } = await mountWithRouter(SearchPalette)
    await wrapper.get('.palette__all').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('gallery')
    expect(router.currentRoute.value.query.q).toBe('a-very-unlikely-query')
  })

  it('closes on Escape', async () => {
    const palette = useSearchPalette()
    palette.open('MiyU')
    const { wrapper } = await mountWithRouter(SearchPalette)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(palette.isOpen.value).toBe(false)
    expect(wrapper.find('.palette').exists()).toBe(false)
  })

  it('offers a touch-friendly close button', async () => {
    const palette = useSearchPalette()
    palette.open('MiyU')
    const { wrapper } = await mountWithRouter(SearchPalette)
    const close = wrapper.get('.palette__close')
    expect(close.attributes('aria-label')).toBe('关闭搜索')
    await close.trigger('click')
    await flushPromises()
    expect(palette.isOpen.value).toBe(false)
  })
})
