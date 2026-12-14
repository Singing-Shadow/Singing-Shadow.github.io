import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import FilterBar from '@/components/FilterBar.vue'
import { authors, series, tagOptions } from '@/data/catalog'
import type { GalleryFilters } from '@/data/types'
import { DEFAULT_FILTERS } from '@/lib/gallery-query'

const filters: GalleryFilters = { ...DEFAULT_FILTERS, query: '', series: '', favoritesOnly: false }
const props = {
  filters,
  seriesOptions: series.slice(0, 3).map((item) => ({ name: item.name, count: item.count })),
  authorOptions: authors.slice(0, 3).map((item) => ({ name: item.name, count: item.count })),
  tagOptions: tagOptions.slice(0, 5),
  resultCount: 18,
  total: 60,
  view: 'grid' as const,
  favoritesCount: 2,
}

function lastFilters(wrapper: ReturnType<typeof mount>): GalleryFilters {
  const emitted = wrapper.emitted('update:filters') as GalleryFilters[][]
  return emitted[emitted.length - 1]![0] as GalleryFilters
}

describe('FilterBar', () => {
  it('updates the query', async () => {
    const wrapper = mount(FilterBar, { props })
    await wrapper.get('input[type="search"]').setValue('miyu')
    expect(lastFilters(wrapper).query).toBe('miyu')
    expect(wrapper.find('.filter-search__clear').exists()).toBe(false)
  })

  it('shows a clear button for an existing query', async () => {
    const wrapper = mount(FilterBar, { props: { ...props, filters: { ...filters, query: 'x' } } })
    await wrapper.get('.filter-search__clear').trigger('click')
    expect(lastFilters(wrapper).query).toBe('')
  })

  it('toggles series chips', async () => {
    const wrapper = mount(FilterBar, { props })
    const arcaea = wrapper
      .findAll('.filter-bar__series .chip')
      .find((chip) => chip.text().includes('Arcaea'))
    await arcaea!.trigger('click')
    expect(lastFilters(wrapper).series).toBe('Arcaea')
  })

  it('updates author, tag and sort selects', async () => {
    const wrapper = mount(FilterBar, { props })
    const selects = wrapper.findAll('select')
    await selects[0]!.setValue('MiyU')
    expect(lastFilters(wrapper).author).toBe('MiyU')
    await selects[1]!.setValue(tagOptions[0]!.name)
    expect(lastFilters(wrapper).tag).toBe(tagOptions[0]!.name)
    await selects[2]!.setValue('popular')
    expect(lastFilters(wrapper).sort).toBe('popular')
  })

  it('toggles favorites-only and the view mode', async () => {
    const wrapper = mount(FilterBar, { props })
    await wrapper.get('.filter-favorite').trigger('click')
    expect(lastFilters(wrapper).favoritesOnly).toBe(true)
    await wrapper.get('button[aria-label="列表视图"]').trigger('click')
    expect(wrapper.emitted('update:view')?.[0]).toEqual(['list'])
    await wrapper.get('button[aria-label="文本总列表"]').trigger('click')
    expect(wrapper.emitted('update:view')?.[1]).toEqual(['text'])
  })

  it('removes individual active filters and resets everything', async () => {
    const wrapper = mount(FilterBar, {
      props: {
        ...props,
        filters: { ...filters, query: 'x', series: 'Arcaea', favoritesOnly: true },
      },
    })
    const active = wrapper.findAll('.active-filter')
    expect(active).toHaveLength(3)
    await active[0]!.trigger('click')
    expect(lastFilters(wrapper).query).toBe('')
    await wrapper.get('.filter-bar__reset').trigger('click')
    expect(lastFilters(wrapper)).toEqual(DEFAULT_FILTERS)
  })

  it('focuses the search field on "/"', async () => {
    const wrapper = mount(FilterBar, { props, attachTo: document.body })
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/' }))
    expect(document.activeElement).toBe(wrapper.get('input[type="search"]').element)
  })
})
