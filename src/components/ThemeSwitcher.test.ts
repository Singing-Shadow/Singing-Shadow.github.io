import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import { resetThemeForTests, useTheme } from '@/composables/useTheme'

describe('ThemeSwitcher', () => {
  beforeEach(() => resetThemeForTests())

  it('cycles through theme preferences', async () => {
    const wrapper = mount(ThemeSwitcher)
    const button = wrapper.get('button')
    await button.trigger('click')
    await nextTick()
    expect(useTheme().preference.value).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')

    await button.trigger('click')
    await nextTick()
    expect(useTheme().preference.value).toBe('system')
    await button.trigger('click')
    await nextTick()
    expect(useTheme().preference.value).toBe('dark')
    expect(button.attributes('title')).toContain('深色')
  })
})
