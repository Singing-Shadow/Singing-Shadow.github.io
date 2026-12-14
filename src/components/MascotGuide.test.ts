import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'

import MascotGuide from '@/components/MascotGuide.vue'
import { mountWithRouter } from '@/test/router'

describe('MascotGuide', () => {
  it('opens with a home tip and closes with Escape', async () => {
    const { wrapper } = await mountWithRouter(MascotGuide, { route: '/' })
    const trigger = wrapper.get('.mascot-guide__trigger')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    expect(wrapper.text()).toContain('VIIM')
    expect(wrapper.text()).toContain('今天想从哪里开始')
    expect(wrapper.find('#mascot-guide-panel').exists()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(wrapper.find('#mascot-guide-panel').exists()).toBe(false)
  })

  it('gives route-aware tips', async () => {
    const { wrapper } = await mountWithRouter(MascotGuide, { route: '/gallery' })
    await wrapper.get('.mascot-guide__trigger').trigger('click')
    expect(wrapper.text()).toContain('按 / 直接搜')
    expect(wrapper.text()).toContain('去排行榜')
  })

  it('picks a random artwork from the panel', async () => {
    const { wrapper, router } = await mountWithRouter(MascotGuide, { route: '/gallery' })
    await wrapper.get('.mascot-guide__trigger').trigger('click')
    const random = wrapper.findAll('button').find((button) => button.text().includes('随机选一幅'))
    await random!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('work')
    expect(wrapper.find('#mascot-guide-panel').exists()).toBe(false)
  })

  it('follows the secondary navigation action', async () => {
    const { wrapper, router } = await mountWithRouter(MascotGuide, { route: '/gallery' })
    await wrapper.get('.mascot-guide__trigger').trigger('click')
    const secondary = wrapper.findAll('button').find((button) => button.text().includes('去排行榜'))
    await secondary!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/ranking')
  })
})
