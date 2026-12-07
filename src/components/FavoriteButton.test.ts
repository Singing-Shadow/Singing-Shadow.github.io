import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import FavoriteButton from '@/components/FavoriteButton.vue'
import { resetFavoritesForTests, useFavorites } from '@/composables/useFavorites'
import { resetToastsForTests, useToast } from '@/composables/useToast'

describe('FavoriteButton', () => {
  beforeEach(() => {
    resetFavoritesForTests()
    resetToastsForTests()
  })

  it('toggles the favorite state and announces it', async () => {
    const wrapper = mount(FavoriteButton, {
      props: { artworkId: 16, title: 'SHE - BLACK RAT', label: true },
    })
    const button = wrapper.get('button')
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(button.attributes('aria-label')).toContain('收藏')

    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(button.text()).toContain('已收藏')
    expect(useFavorites().isFavorite(16)).toBe(true)
    expect(useToast().toasts.value[0]?.tone).toBe('rose')

    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(useFavorites().isFavorite(16)).toBe(false)
  })
})
