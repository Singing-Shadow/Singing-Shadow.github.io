import { describe, expect, it } from 'vitest'

import AppFooter from '@/components/AppFooter.vue'
import BrandLogo from '@/components/BrandLogo.vue'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/PageHeader.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import SeriesCard from '@/components/SeriesCard.vue'
import SpotlightCard from '@/components/SpotlightCard.vue'
import { getArtwork, series } from '@/data/catalog'
import { stats } from '@/data/catalog'
import { mountWithRouter } from '@/test/router'

describe('layout building blocks', () => {
  it('renders the footer navigation and stats', async () => {
    const { wrapper } = await mountWithRouter(AppFooter)
    expect(wrapper.text()).toContain(`${stats.artworks} 幅作品`)
    expect(wrapper.text()).toContain('全部作品')
    expect(wrapper.text()).toContain('Vue 3')
  })

  it('renders the brand logo', async () => {
    const { wrapper } = await mountWithRouter(BrandLogo)
    expect(wrapper.text()).toContain('Pising')
    expect(wrapper.find('img').attributes('src')).toContain('brand/ikou.png')
  })

  it('renders page headers and section headings', async () => {
    const header = await mountWithRouter(PageHeader, {
      props: { eyebrow: 'Gallery', title: '全部作品', description: '描述', count: '60' },
    })
    expect(header.wrapper.text()).toContain('全部作品')
    expect(header.wrapper.text()).toContain('60')

    const section = await mountWithRouter(SectionHeading, {
      props: { eyebrow: 'Spotlight', title: '本期精选', linkTo: '/gallery', linkLabel: '全部' },
    })
    expect(section.wrapper.text()).toContain('本期精选')
    expect(section.wrapper.text()).toContain('全部')
  })

  it('renders empty states', async () => {
    const { wrapper } = await mountWithRouter(EmptyState, {
      props: { title: '空的', description: '没有内容' },
    })
    expect(wrapper.text()).toContain('空的')
    expect(wrapper.text()).toContain('没有内容')
  })

  it('renders spotlight cards', async () => {
    const artwork = getArtwork(16)!
    const { wrapper } = await mountWithRouter(SpotlightCard, {
      props: { artwork, kicker: 'Editor’s pick', note: '一段说明', index: 0 },
    })
    expect(wrapper.text()).toContain('Editor’s pick')
    expect(wrapper.text()).toContain(artwork.title)
    expect(wrapper.text()).toContain('一段说明')
  })

  it('renders series cards', async () => {
    const { wrapper } = await mountWithRouter(SeriesCard, { props: { item: series[0]! } })
    expect(wrapper.text()).toContain(series[0]!.name)
    expect(wrapper.text()).toContain(`${series[0]!.count} 幅`)
  })
})
