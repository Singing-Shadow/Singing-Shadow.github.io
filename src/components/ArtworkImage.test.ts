import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ArtworkImage from '@/components/ArtworkImage.vue'
import { getArtwork } from '@/data/catalog'
import { assetUrl, srcset } from '@/lib/asset'

const artwork = getArtwork(1)!
const image = artwork.cover

describe('ArtworkImage', () => {
  it('renders responsive sources, dimensions and a placeholder', () => {
    const wrapper = mount(ArtworkImage, { props: { image, alt: 'Tempest' } })
    const img = wrapper.get('img.artwork-image__img')
    expect(img.attributes('src')).toBe(assetUrl(image.src))
    expect(img.attributes('srcset')).toBe(srcset(image.sources))
    expect(img.attributes('alt')).toBe('Tempest')
    expect(img.attributes('loading')).toBe('lazy')
    expect(img.attributes('width')).toBe(String(image.width))
    expect(wrapper.find('img.artwork-image__placeholder').exists()).toBe(true)
  })

  it('marks the image as loaded and eager when requested', async () => {
    const wrapper = mount(ArtworkImage, { props: { image, alt: 'Tempest', eager: true } })
    const img = wrapper.get('img.artwork-image__img')
    expect(img.attributes('loading')).toBe('eager')
    expect(img.attributes('fetchpriority')).toBe('high')
    await img.trigger('load')
    expect(wrapper.classes()).toContain('is-loaded')
  })

  it('shows a fallback when the image fails', async () => {
    const wrapper = mount(ArtworkImage, { props: { image, alt: 'Tempest' } })
    await wrapper.get('img.artwork-image__img').trigger('error')
    expect(wrapper.classes()).toContain('is-failed')
    expect(wrapper.find('.artwork-image__error').exists()).toBe(true)
    expect(wrapper.find('img.artwork-image__img').exists()).toBe(false)
  })

  it('supports contain fitting', () => {
    const wrapper = mount(ArtworkImage, { props: { image, alt: 'Tempest', fit: 'contain' } })
    expect(wrapper.classes()).toContain('artwork-image--contain')
  })
})
