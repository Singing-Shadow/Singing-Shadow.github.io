import { beforeEach, describe, expect, it } from 'vitest'

import { resetViewModeForTests, useViewMode, VIEW_KEY } from '@/composables/useViewMode'

describe('useViewMode', () => {
  beforeEach(() => resetViewModeForTests())

  it('defaults to grid and cycles grid → list → text', () => {
    const { view, toggleView } = useViewMode()
    expect(view.value).toBe('grid')
    toggleView()
    expect(view.value).toBe('list')
    expect(window.localStorage.getItem(VIEW_KEY)).toBe('list')
    toggleView()
    expect(view.value).toBe('text')
    expect(window.localStorage.getItem(VIEW_KEY)).toBe('text')
    toggleView()
    expect(view.value).toBe('grid')
  })

  it('accepts an explicit view', () => {
    const { view, setView } = useViewMode()
    setView('list')
    expect(view.value).toBe('list')
    setView('text')
    expect(view.value).toBe('text')
    setView('grid')
    expect(window.localStorage.getItem(VIEW_KEY)).toBe('grid')
  })

  it('recovers from invalid storage', () => {
    window.localStorage.setItem(VIEW_KEY, 'masonry')
    resetViewModeForTests()
    const { view } = useViewMode()
    expect(view.value).toBe('grid')
  })
})
