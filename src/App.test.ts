import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import App from '@/App.vue'
import { resetSearchPaletteForTests, useSearchPalette } from '@/composables/useSearchPalette'
import { mountWithRouter } from '@/test/router'

describe('App', () => {
  beforeEach(() => resetSearchPaletteForTests())

  it('renders the shell and opens the search palette with Ctrl/Cmd+K', async () => {
    const { wrapper } = await mountWithRouter(App)
    expect(wrapper.find('.site-header').exists()).toBe(true)
    expect(wrapper.find('.site-footer').exists()).toBe(true)
    expect(wrapper.find('.skip-link').exists()).toBe(true)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    await flushPromises()
    expect(useSearchPalette().isOpen.value).toBe(true)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    await flushPromises()
    expect(useSearchPalette().isOpen.value).toBe(false)
  })
})
