import { afterEach, describe, expect, it, vi } from 'vitest'

import { copyText, downloadFile, exportJson, shareUrl } from '@/lib/share'

describe('share helpers', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'share', {
      writable: true,
      configurable: true,
      value: undefined,
    })
    vi.restoreAllMocks()
  })

  it('copies text through the clipboard API', async () => {
    const clipboard = { writeText: vi.fn().mockResolvedValue(undefined) }
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      configurable: true,
      value: clipboard,
    })
    await expect(copyText('hello')).resolves.toBe(true)
    expect(clipboard.writeText).toHaveBeenCalledWith('hello')
  })

  it('falls back to execCommand when the clipboard is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      configurable: true,
      value: undefined,
    })
    const execCommand = vi.fn().mockReturnValue(true)
    Object.defineProperty(document, 'execCommand', {
      writable: true,
      configurable: true,
      value: execCommand,
    })
    await expect(copyText('fallback')).resolves.toBe(true)
    expect(execCommand).toHaveBeenCalledWith('copy')
  })

  it('uses the Web Share API when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { writable: true, configurable: true, value: share })
    await expect(shareUrl('https://example.com', 'Title')).resolves.toBe(true)
    expect(share).toHaveBeenCalledWith({ title: 'Title', url: 'https://example.com' })
  })

  it('reports cancelled shares', async () => {
    Object.defineProperty(navigator, 'share', {
      writable: true,
      configurable: true,
      value: vi.fn().mockRejectedValue(new Error('cancelled')),
    })
    await expect(shareUrl('https://example.com', 'Title')).resolves.toBe(false)
  })

  it('creates and clicks a download link', () => {
    const click = vi.fn()
    const createElement = vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const element = document.createElementNS('http://www.w3.org/1999/xhtml', tag)
      if (tag === 'a') element.click = click
      return element as HTMLElement
    })
    downloadFile('/media/1/1.jpg', 'work.jpg')
    expect(createElement).toHaveBeenCalledWith('a')
    expect(click).toHaveBeenCalledOnce()
  })

  it('exports JSON as a blob download', () => {
    const createObjectURL = vi.fn().mockReturnValue('blob:test')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      writable: true,
      configurable: true,
      value: createObjectURL,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      writable: true,
      configurable: true,
      value: revokeObjectURL,
    })
    const click = vi.fn()
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const element = document.createElementNS('http://www.w3.org/1999/xhtml', tag)
      if (tag === 'a') element.click = click
      return element as HTMLElement
    })
    exportJson('favorites.json', { count: 1 })
    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(click).toHaveBeenCalledOnce()
  })
})
