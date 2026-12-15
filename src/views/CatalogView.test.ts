import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ArtworkTextTable from '@/components/ArtworkTextTable.vue'
import { artworks } from '@/data/catalog'
import CatalogView from '@/views/CatalogView.vue'
import { mountWithRouter } from '@/test/router'

describe('ArtworkTextTable', () => {
  it('renders a text-only row per artwork with links and stats', async () => {
    const works = artworks.slice(0, 3)
    const { wrapper } = await mountWithRouter(ArtworkTextTable, { props: { works } })
    expect(wrapper.findAll('.text-table__row')).toHaveLength(3)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('a[href^="/works/"]').exists()).toBe(true)
    expect(wrapper.find('a[href^="/authors/"]').exists()).toBe(true)
  })

  it('highlights title search matches', async () => {
    const work = artworks.find((item) => item.title.length > 2)!
    const { wrapper } = await mountWithRouter(ArtworkTextTable, {
      props: { works: [work], query: work.title.slice(0, 2) },
    })
    expect(wrapper.find('mark').exists()).toBe(true)
  })
})

describe('CatalogView', () => {
  it('lists the whole collection as text without images', async () => {
    const { wrapper } = await mountWithRouter(CatalogView, { route: '/catalog' })
    expect(wrapper.get('.page-header__title').text()).toBe('文本总目录')
    expect(wrapper.findAll('.text-table__row')).toHaveLength(artworks.length)
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('filters and sorts the text list', async () => {
    const { wrapper } = await mountWithRouter(CatalogView, { route: '/catalog' })
    const input = wrapper.get('input[type="search"]')
    await input.setValue('MiyU')
    await flushPromises()
    expect(wrapper.findAll('.text-table__row').length).toBeLessThan(artworks.length)
    expect(wrapper.findAll('.text-table__row').length).toBeGreaterThan(0)
    const before = wrapper.get('.text-table__title').text()
    await wrapper.get('select').setValue('title')
    await flushPromises()
    expect(wrapper.get('.text-table__title').text().length).toBeGreaterThan(0)
    expect(wrapper.text()).toContain(before.split(' ')[0] ?? '')
  })

  it('shows a mascot empty state and clears the search', async () => {
    const { wrapper } = await mountWithRouter(CatalogView, { route: '/catalog' })
    await wrapper.get('input[type="search"]').setValue('a-very-unlikely-query')
    await flushPromises()
    expect(wrapper.text()).toContain('没有匹配的作品')
    expect(wrapper.find('.mascot-bubble').exists()).toBe(true)
    const clear = wrapper.findAll('button').find((button) => button.text() === '清空搜索')
    await clear!.trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.text-table__row')).toHaveLength(artworks.length)
  })
})
