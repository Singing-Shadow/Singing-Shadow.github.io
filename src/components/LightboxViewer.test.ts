import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import LightboxViewer from '@/components/LightboxViewer.vue'
import { getArtwork } from '@/data/catalog'

const images = getArtwork(59)!.images

function mountLightbox(open = true, index = 0, count = 4) {
  return mount(LightboxViewer, {
    props: { open, images: images.slice(0, count), index, title: 'Charlotte' },
    attachTo: document.body,
    global: { stubs: { Teleport: true } },
  })
}

describe('LightboxViewer', () => {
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
})
