import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import DownloadDialog from '@/components/DownloadDialog.vue'
import { resetToastsForTests } from '@/composables/useToast'
import { getArtwork } from '@/data/catalog'
import type * as ShareModule from '@/lib/share'

const { downloadFile } = vi.hoisted(() => ({ downloadFile: vi.fn() }))
vi.mock('@/lib/share', async (importOriginal) => {
  const actual = await importOriginal<typeof ShareModule>()
  return { ...actual, downloadFile }
})

function mountDialog(open = true, artworkId = 1) {
  return mount(DownloadDialog, {
    props: { open, artwork: getArtwork(artworkId)! },
    attachTo: document.body,
    global: { stubs: { Teleport: true } },
  })
}

describe('DownloadDialog', () => {
  beforeEach(() => {
    downloadFile.mockReset()
    resetToastsForTests()
  })

  it('rejects an empty or incorrect password', async () => {
    const wrapper = mountDialog()
    const form = wrapper.get('form')
    await form.trigger('submit')
    expect(wrapper.text()).toContain('请输入下载密码')

    await wrapper.get('input[type="password"]').setValue('wrong')
    await form.trigger('submit')
    expect(wrapper.text()).toContain('密码不正确')
    expect(downloadFile).not.toHaveBeenCalled()
  })

  it('downloads a single image with the correct password', async () => {
    const wrapper = mountDialog()
    await wrapper.get('input[type="password"]').setValue('616')
    await wrapper.get('form').trigger('submit')
    expect(downloadFile).toHaveBeenCalledWith('/media/1/1.jpg', 'Tempest.jpg')
    expect(wrapper.emitted('update:open')?.[0]).toEqual([false])
  })

  it('downloads a ZIP for multi-image works', async () => {
    const wrapper = mountDialog(true, 59)
    await wrapper.get('input[type="password"]').setValue('616')
    await wrapper.get('form').trigger('submit')
    expect(downloadFile).toHaveBeenCalledWith('/media/59/pising-59.zip', 'pising-59.zip')
  })

  it('toggles password visibility and closes', async () => {
    const wrapper = mountDialog()
    const input = wrapper.get('input')
    await wrapper.get('button[aria-label="显示密码"]').trigger('click')
    expect(input.attributes('type')).toBe('text')
    await wrapper.get('button[aria-label="关闭下载窗口"]').trigger('click')
    expect(wrapper.emitted('update:open')?.[0]).toEqual([false])
  })
})
