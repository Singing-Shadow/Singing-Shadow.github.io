import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import NotFoundView from '@/views/NotFoundView.vue'
import { resetSearchPaletteForTests, useSearchPalette } from '@/composables/useSearchPalette'
import { mountWithRouter } from '@/test/router'

describe('NotFoundView', () => {
  it('renders the 404 page and opens search', async () => {
    resetSearchPaletteForTests()
    const { wrapper } = await mountWithRouter(NotFoundView, { route: '/nope' })
    expect(wrapper.text()).toContain('404')
    expect(wrapper.text()).toContain('被风吹走了')
    const search = wrapper.findAll('button').find((button) => button.text().includes('搜索作品'))
    await search!.trigger('click')
    expect(useSearchPalette().isOpen.value).toBe(true)
  })

  it('navigates to a random artwork', async () => {
    const { wrapper, router } = await mountWithRouter(NotFoundView, { route: '/nope' })
    const random = wrapper.findAll('button').find((button) => button.text().includes('随机一幅'))
    await random!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('work')
  })
})
