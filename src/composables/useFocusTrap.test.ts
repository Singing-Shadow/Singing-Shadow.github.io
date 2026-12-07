import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'

import { useFocusTrap } from '@/composables/useFocusTrap'

describe('useFocusTrap', () => {
  it('calls onEscape and restores focus', async () => {
    const onEscape = vi.fn()
    const active = ref(false)
    const container = ref<HTMLElement | null>(null)
    const Test = defineComponent({
      setup() {
        useFocusTrap(container, active, onEscape)
        return () =>
          h('div', { ref: container, tabindex: -1 }, [h('button', { id: 'inside' }, 'inside')])
      },
    })
    mount(Test, { attachTo: document.body })
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    outside.focus()
    expect(document.activeElement).toBe(outside)

    active.value = true
    await nextTick()
    await nextTick()
    expect(document.activeElement).not.toBe(outside)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(onEscape).toHaveBeenCalledOnce()

    active.value = false
    await nextTick()
    expect(document.activeElement).toBe(outside)
    outside.remove()
  })

  it('ignores key presses while inactive', () => {
    const onEscape = vi.fn()
    const active = ref(false)
    const container = ref<HTMLElement | null>(null)
    const Test = defineComponent({
      setup() {
        useFocusTrap(container, active, onEscape)
        return () => h('div', { ref: container })
      },
    })
    mount(Test)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(onEscape).not.toHaveBeenCalled()
  })
})
