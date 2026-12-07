import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import { resetScrollLockForTests, useBodyScrollLock } from '@/composables/useBodyScrollLock'

describe('useBodyScrollLock', () => {
  beforeEach(() => resetScrollLockForTests())

  it('locks and restores body scrolling', async () => {
    const active = ref(false)
    const Test = defineComponent({
      setup() {
        useBodyScrollLock(active)
        return () => h('div', 'dialog')
      },
    })
    mount(Test)
    expect(document.body.style.overflow).toBe('')

    active.value = true
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')

    active.value = false
    await nextTick()
    expect(document.body.style.overflow).toBe('')
  })

  it('supports nested locks with a counter', async () => {
    const first = ref(false)
    const second = ref(false)
    const A = defineComponent({
      setup() {
        useBodyScrollLock(first)
        return () => h('div')
      },
    })
    const B = defineComponent({
      setup() {
        useBodyScrollLock(second)
        return () => h('div')
      },
    })
    mount(A)
    mount(B)
    first.value = true
    second.value = true
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    first.value = false
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    second.value = false
    await nextTick()
    expect(document.body.style.overflow).toBe('')
  })

  it('restores on unmount', async () => {
    const active = ref(true)
    const Test = defineComponent({
      setup() {
        useBodyScrollLock(active)
        return () => h('div')
      },
    })
    const wrapper = mount(Test)
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    wrapper.unmount()
    expect(document.body.style.overflow).toBe('')
  })
})
