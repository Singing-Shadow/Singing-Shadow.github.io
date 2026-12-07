import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import BackToTop from '@/components/BackToTop.vue'

describe('BackToTop', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'scrollY', { writable: true, configurable: true, value: 0 })
    vi.mocked(window.scrollTo).mockClear()
  })

  it('appears after scrolling and scrolls back to the top', async () => {
    const wrapper = mount(BackToTop)
    expect(wrapper.find('button').exists()).toBe(false)

    Object.defineProperty(window, 'scrollY', { writable: true, configurable: true, value: 900 })
    window.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('button').exists()).toBe(true)

    await wrapper.get('button').trigger('click')
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
  })
})
