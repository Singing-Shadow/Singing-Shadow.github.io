import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import RandomPickCard from '@/components/RandomPickCard.vue'
import { mountWithRouter } from '@/test/router'

describe('RandomPickCard', () => {
  it('starts with a deterministic daily pick and explains the mascot role', async () => {
    const { wrapper } = await mountWithRouter(RandomPickCard, { route: '/' })
    expect(wrapper.text()).toContain('今日随机推荐')
    expect(wrapper.text()).toContain('VIIM')
    expect(wrapper.text()).toContain('为什么是 VIIM')
    expect(wrapper.get('.random-pick__title').text().length).toBeGreaterThan(0)
  })

  it('shuffles to a different artwork without leaving the page', async () => {
    const { wrapper, router } = await mountWithRouter(RandomPickCard, { route: '/' })
    const before = wrapper.get('.random-pick__media').attributes('href')
    await wrapper.get('.random-pick__shuffle').trigger('click')
    await flushPromises()
    const after = wrapper.get('.random-pick__media').attributes('href')
    expect(after).not.toBe(before)
    expect(wrapper.text()).toContain('随机推荐')
    expect(wrapper.text()).not.toContain('今日随机推荐')
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('keeps the last few picks out of the next draw', async () => {
    const { wrapper } = await mountWithRouter(RandomPickCard, { route: '/' })
    const seen = new Set<string>()
    seen.add(wrapper.get('.random-pick__media').attributes('href')!)
    for (let index = 0; index < 4; index += 1) {
      await wrapper.get('.random-pick__shuffle').trigger('click')
      await flushPromises()
      const href = wrapper.get('.random-pick__media').attributes('href')!
      expect(seen.has(href)).toBe(false)
      seen.add(href)
    }
  })
})
