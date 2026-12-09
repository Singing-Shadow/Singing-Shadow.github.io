<script setup lang="ts">
import { Download, Eye, EyeOff, LockKeyhole, X } from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'

import ArtworkImage from '@/components/ArtworkImage.vue'
import { useBodyScrollLock } from '@/composables/useBodyScrollLock'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { pushToast } from '@/composables/useToast'
import type { Artwork } from '@/data/types'
import { SITE } from '@/data/site'
import { assetUrl } from '@/lib/asset'
import { formatBytes, formatResolution } from '@/lib/format'
import { downloadFile } from '@/lib/share'

const props = defineProps<{
  open: boolean
  artwork: Artwork
}>()

const emit = defineEmits<{ 'update:open': [value: boolean] }>()

const container = ref<HTMLElement | null>(null)
const passwordInput = ref<HTMLInputElement | null>(null)
const password = ref('')
const reveal = ref(false)
const error = ref('')
const active = computed(() => props.open)

useBodyScrollLock(active)
useFocusTrap(container, active, close)

watch(
  () => props.open,
  (open) => {
    if (open) {
      password.value = ''
      error.value = ''
      reveal.value = false
      void nextTick(() => passwordInput.value?.focus())
    }
  },
)

const totalBytes = computed(() =>
  props.artwork.images.reduce((total, image) => total + image.bytes, 0),
)

function close(): void {
  emit('update:open', false)
}

function submit(): void {
  if (!password.value) {
    error.value = '请输入下载密码。'
    return
  }
  if (password.value !== SITE.downloadPasscode) {
    error.value = '密码不正确，请再试一次。'
    passwordInput.value?.select()
    return
  }

  if (props.artwork.downloadZip) {
    downloadFile(assetUrl(props.artwork.downloadZip), `pising-${props.artwork.id}.zip`)
    pushToast('开始下载打包文件…', { tone: 'success' })
  } else {
    const image = props.artwork.images[0]
    if (!image) return
    const safeTitle = props.artwork.title.replace(/[\\/:*?"<>|]/g, '_')
    downloadFile(assetUrl(image.original), `${safeTitle}.${image.ext}`)
    pushToast('开始下载原图…', { tone: 'success' })
  }
  close()
}
</script>

<template>
  <Teleport to="body">
    <Transition name="dialog">
      <div v-if="open" class="download-overlay" @click.self="close">
        <section
          ref="container"
          class="download-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="download-title"
          aria-describedby="download-note"
        >
          <header class="download-dialog__header">
            <div class="download-dialog__heading">
              <span class="download-dialog__icon" aria-hidden="true">
                <LockKeyhole :size="18" />
              </span>
              <div>
                <h2 id="download-title">下载原图</h2>
                <p>需要输入收藏密码</p>
              </div>
            </div>
            <button
              type="button"
              class="download-dialog__close"
              aria-label="关闭下载窗口"
              @click="close"
            >
              <X :size="18" aria-hidden="true" />
            </button>
          </header>

          <div class="download-dialog__work">
            <span class="download-dialog__thumb">
              <ArtworkImage :image="artwork.cover" :alt="artwork.title" sizes="120px" fit="cover" />
            </span>
            <div class="download-dialog__work-meta">
              <strong>{{ artwork.title }}</strong>
              <span>{{ artwork.author }} · {{ artwork.series }}</span>
              <span>
                {{ artwork.imageCount }} 张 ·
                {{ formatResolution(artwork.cover.width, artwork.cover.height) }} ·
                {{ formatBytes(totalBytes) }}
              </span>
            </div>
          </div>

          <form class="download-dialog__form" @submit.prevent="submit">
            <label class="download-dialog__label" for="download-password">下载密码</label>
            <div class="password-field" :class="{ 'has-error': error }">
              <LockKeyhole :size="16" class="password-field__icon" aria-hidden="true" />
              <input
                id="download-password"
                ref="passwordInput"
                v-model="password"
                :type="reveal ? 'text' : 'password'"
                class="password-field__input"
                placeholder="请输入密码"
                autocomplete="off"
                data-autofocus
                @input="error = ''"
              />
              <button
                type="button"
                class="password-field__toggle"
                :aria-label="reveal ? '隐藏密码' : '显示密码'"
                @click="reveal = !reveal"
              >
                <EyeOff v-if="reveal" :size="16" aria-hidden="true" />
                <Eye v-else :size="16" aria-hidden="true" />
              </button>
            </div>
            <p v-if="error" class="download-dialog__error" role="alert">{{ error }}</p>

            <p id="download-note" class="download-dialog__note">
              下载仅供个人收藏与学习使用，作品版权归原作者所有。请勿用于商业用途或二次发布。
              前端密码仅用于减少误触，并不构成加密保护。
            </p>

            <div class="download-dialog__actions">
              <button type="button" class="btn btn--ghost" @click="close">取消</button>
              <button type="submit" class="btn btn--primary">
                <Download :size="16" aria-hidden="true" />
                {{ artwork.imageCount > 1 ? '下载打包文件' : '下载原图' }}
              </button>
            </div>
          </form>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.download-overlay {
  position: fixed;
  inset: 0;
  z-index: 270;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: var(--overlay);
  backdrop-filter: blur(8px);
}

.download-dialog {
  width: min(100%, 480px);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
}

.download-dialog__header {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 20px 20px 16px;
  border-bottom: 1px solid var(--line);
}

.download-dialog__heading {
  display: flex;
  gap: 12px;
  align-items: center;
}

.download-dialog__icon {
  display: grid;
  width: 40px;
  height: 40px;
  color: var(--brand-ink);
  background: var(--brand-soft);
  border-radius: var(--radius-full);
  place-items: center;
}

.download-dialog__heading h2 {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 600;
}

.download-dialog__heading p {
  margin-top: 1px;
  font-size: 0.74rem;
  color: var(--muted);
}

.download-dialog__close {
  display: grid;
  width: 34px;
  height: 34px;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
}

.download-dialog__close:hover {
  color: var(--ink);
  background: var(--bg-subtle);
}

.download-dialog__work {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 16px 20px;
  background: var(--bg-subtle);
}

.download-dialog__thumb {
  display: block;
  flex: none;
  width: 64px;
  overflow: hidden;
  border-radius: var(--radius-sm);
}

.download-dialog__thumb :deep(.artwork-image) {
  aspect-ratio: 1 !important;
}

.download-dialog__work-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.download-dialog__work-meta strong {
  overflow: hidden;
  font-size: 0.86rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.download-dialog__work-meta span {
  overflow: hidden;
  font-size: 0.7rem;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.download-dialog__form {
  padding: 18px 20px 20px;
}

.download-dialog__label {
  display: block;
  margin-bottom: 7px;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--ink-2);
}

.password-field {
  display: flex;
  gap: 8px;
  align-items: center;
  height: 44px;
  padding: 0 8px 0 12px;
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  transition:
    border-color 0.2s var(--ease),
    box-shadow 0.2s var(--ease);
}

.password-field:focus-within {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px var(--brand-soft);
}

.password-field.has-error {
  border-color: var(--danger);
}

.password-field__icon {
  flex: none;
  color: var(--faint);
}

.password-field__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  font-size: 0.9rem;
  background: transparent;
  border: 0;
  outline: 0;
}

.password-field__toggle {
  display: grid;
  flex: none;
  width: 30px;
  height: 30px;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
}

.password-field__toggle:hover {
  color: var(--ink);
  background: var(--line);
}

.download-dialog__error {
  margin-top: 6px;
  font-size: 0.72rem;
  color: var(--danger);
}

.download-dialog__note {
  margin-top: 14px;
  font-size: 0.7rem;
  line-height: 1.7;
  color: var(--faint);
}

.download-dialog__actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 18px;
}

.dialog-enter-active,
.dialog-leave-active {
  transition: opacity 0.2s var(--ease);
}

.dialog-enter-active .download-dialog,
.dialog-leave-active .download-dialog {
  transition: transform 0.24s var(--ease);
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
}

.dialog-enter-from .download-dialog {
  transform: translateY(12px) scale(0.98);
}

@media (max-width: 520px) {
  .download-overlay {
    align-items: flex-end;
    padding: 0;
  }

  .download-dialog {
    width: 100%;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  }

  .download-dialog__actions {
    flex-direction: column-reverse;
  }

  .download-dialog__actions .btn {
    width: 100%;
  }
}
</style>
