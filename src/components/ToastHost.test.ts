import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import ToastHost from '@/components/ToastHost.vue'
import { pushToast, resetToastsForTests, useToast } from '@/composables/useToast'

describe('ToastHost', () => {
  beforeEach(() => resetToastsForTests())

  it('renders and dismisses toasts', async () => {
    pushToast('已收藏')
    const wrapper = mount(ToastHost, { global: { stubs: { Teleport: true } } })
    expect(wrapper.text()).toContain('已收藏')
    await wrapper.get('.toast__close').trigger('click')
    await flushPromises()
    expect(useToast().toasts.value).toHaveLength(0)
  })

  it('runs the toast action', async () => {
    let undone = false
    pushToast('已清空', { action: { label: '撤销', run: () => (undone = true) } })
    const wrapper = mount(ToastHost, { global: { stubs: { Teleport: true } } })
    await wrapper.get('.toast__action').trigger('click')
    expect(undone).toBe(true)
  })
})
