import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  dismissToast,
  pushToast,
  resetToastsForTests,
  TOAST_DURATION,
  useToast,
} from '@/composables/useToast'

describe('useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetToastsForTests()
  })

  afterEach(() => {
    vi.useRealTimers()
    resetToastsForTests()
  })

  it('pushes and dismisses toasts', () => {
    const id = pushToast('已收藏')
    const { toasts } = useToast()
    expect(toasts.value).toHaveLength(1)
    expect(toasts.value[0]?.message).toBe('已收藏')
    dismissToast(id)
    expect(toasts.value).toHaveLength(0)
  })

  it('automatically dismisses after the default duration', () => {
    pushToast('自动消失')
    const { toasts } = useToast()
    vi.advanceTimersByTime(TOAST_DURATION - 1)
    expect(toasts.value).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(toasts.value).toHaveLength(0)
  })

  it('keeps at most three toasts', () => {
    pushToast('one')
    pushToast('two')
    pushToast('three')
    pushToast('four')
    const { toasts } = useToast()
    expect(toasts.value.map((toast) => toast.message)).toEqual(['two', 'three', 'four'])
  })

  it('supports an action with a longer lifetime', () => {
    const run = vi.fn()
    pushToast('已清空', { tone: 'rose', action: { label: '撤销', run } })
    const { toasts } = useToast()
    expect(toasts.value[0]?.tone).toBe('rose')
    vi.advanceTimersByTime(TOAST_DURATION)
    expect(toasts.value).toHaveLength(1)
    toasts.value[0]?.action?.run()
    expect(run).toHaveBeenCalledOnce()
  })
})
