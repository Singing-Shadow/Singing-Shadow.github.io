import { describe, expect, it } from 'vitest'

import AuthorView from '@/views/AuthorView.vue'
import { artworksByAuthor } from '@/data/catalog'
import { mountWithRouter } from '@/test/router'

describe('AuthorView', () => {
  it('renders an author and their works', async () => {
    const { wrapper } = await mountWithRouter(AuthorView, { route: '/authors/MiyU' })
    expect(wrapper.get('.author-header__copy h1').text()).toBe('MiyU')
    expect(wrapper.text()).toContain(String(artworksByAuthor('MiyU').length))
    expect(wrapper.findAll('.artwork-card')).toHaveLength(artworksByAuthor('MiyU').length)
    expect(wrapper.text()).toContain('同系列的其他作者')
    expect(wrapper.find('.author-about').exists()).toBe(true)
    expect(wrapper.text()).toContain('Pixiv 主页')
    expect(wrapper.get('.author-about__bio').text().length).toBeGreaterThan(20)
  })

  it('expands a long author bio', async () => {
    const { wrapper } = await mountWithRouter(AuthorView, { route: '/authors/しぐれうい' })
    const toggle = wrapper.find('.author-about__toggle')
    expect(toggle.exists()).toBe(true)
    const before = wrapper.get('.author-about__bio').text()
    await toggle.trigger('click')
    const after = wrapper.get('.author-about__bio').text()
    expect(after.length).toBeGreaterThan(before.length)
    expect(toggle.attributes('aria-expanded')).toBe('true')
  })

  it('renders the 404 view for unknown authors', async () => {
    const { wrapper } = await mountWithRouter(AuthorView, { route: '/authors/Nobody' })
    expect(wrapper.find('.not-found').exists()).toBe(true)
  })
})
