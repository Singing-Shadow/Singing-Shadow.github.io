import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import AboutView from '@/views/AboutView.vue'
import { resetShortcutHelpForTests, useShortcutHelp } from '@/composables/useShortcutHelp'
import { authors } from '@/data/catalog'
import { SITE } from '@/data/site'
import { mountWithRouter } from '@/test/router'

describe('AboutView', () => {
  beforeEach(() => resetShortcutHelpForTests())

  it('renders the story, design, credits and site info', async () => {
    const { wrapper } = await mountWithRouter(AboutView, { route: '/about' })
    expect(wrapper.text()).toContain('一座不着急')
    expect(wrapper.text()).toContain('它是怎么来的')
    expect(wrapper.text()).toContain('界面与气质')
    expect(wrapper.text()).toContain('看板娘，是 Arcaea 的 VIIM')
    expect(wrapper.text()).toContain('Paranoid Arc')
    expect(wrapper.findAll('.about-mascot__facts > div')).toHaveLength(5)
    expect(wrapper.findAll('.credit-author')).toHaveLength(authors.length)
    expect(wrapper.text()).toContain(`v${SITE.version}`)
    expect(wrapper.text()).toContain('MIT')
  })

  it('opens the shortcut help panel from the interaction section', async () => {
    const { wrapper } = await mountWithRouter(AboutView, { route: '/about' })
    await wrapper.get('.interaction-panel .btn').trigger('click')
    await flushPromises()
    expect(useShortcutHelp().isOpen.value).toBe(true)
  })
})
