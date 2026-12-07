<script setup lang="ts">
import { ChevronLeft, ChevronRight, ExternalLink, X } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import ArtworkImage from '@/components/ArtworkImage.vue'
import { useBodyScrollLock } from '@/composables/useBodyScrollLock'
import { useFocusTrap } from '@/composables/useFocusTrap'
import type { ArtworkImage as ArtworkImageType } from '@/data/types'
import { assetUrl } from '@/lib/asset'

const props = defineProps<{
  open: boolean
  images: ArtworkImageType[]
  index: number
  title: string
}>()

const emit = defineEmits<{
  close: []
  'update:index': [value: number]
}>()

const container = ref<HTMLElement | null>(null)
const active = computed(() => props.open)
const current = computed(() => props.images[props.index] ?? props.images[0])
const multiple = computed(() => props.images.length > 1)
const originalUrl = computed(() => (current.value ? assetUrl(current.value.original) : ''))

useBodyScrollLock(active)
useFocusTrap(container, active, () => emit('close'))

function close(): void {
  emit('close')
}

function step(delta: number): void {
  if (!multiple.value) return
  const length = props.images.length
  const next = (props.index + delta + length) % length
  emit('update:index', next)
}

function onKeydown(event: KeyboardEvent): void {
  if (!props.open) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) window.addEventListener('keydown', onKeydown)
    else window.removeEventListener('keydown', onKeydown)
  },
  { immediate: true },
)

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox">
      <div v-if="open && current" class="lightbox" @click.self="close">
        <section
          ref="container"
          class="lightbox__panel"
          role="dialog"
          aria-modal="true"
          :aria-label="`查看《${title}》大图`"
        >
          <header class="lightbox__header">
            <div class="lightbox__title">
              <span>{{ title }}</span>
              <span class="lightbox__count"> {{ index + 1 }} / {{ images.length }} </span>
            </div>
            <div class="lightbox__tools">
              <a
                :href="originalUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="lightbox__tool"
                aria-label="在新标签页打开原图"
                title="打开原图"
              >
                <ExternalLink :size="17" aria-hidden="true" />
              </a>
              <button
                type="button"
                class="lightbox__tool"
                aria-label="关闭大图"
                data-autofocus
                @click="close"
              >
                <X :size="18" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div class="lightbox__stage" @click.self="close">
            <button
              v-if="multiple"
              type="button"
              class="lightbox__nav lightbox__nav--prev"
              aria-label="上一张"
              @click="step(-1)"
            >
              <ChevronLeft :size="22" aria-hidden="true" />
            </button>

            <div class="lightbox__image">
              <ArtworkImage
                :key="`${current.original}-${index}`"
                :image="current"
                :alt="`${title} 第 ${index + 1} 张`"
                sizes="90vw"
                fit="contain"
                eager
              />
            </div>

            <button
              v-if="multiple"
              type="button"
              class="lightbox__nav lightbox__nav--next"
              aria-label="下一张"
              @click="step(1)"
            >
              <ChevronRight :size="22" aria-hidden="true" />
            </button>
          </div>

          <footer class="lightbox__footer">
            <span>{{ current.width }} × {{ current.height }}</span>
            <span v-if="multiple">← → 切换 · Esc 关闭</span>
            <span v-else>Esc 关闭</span>
            <a :href="originalUrl" target="_blank" rel="noopener noreferrer">查看原图</a>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 260;
  display: flex;
  align-items: stretch;
  justify-content: center;
  padding: clamp(0px, 2vw, 24px);
  background: rgba(7, 10, 14, 0.9);
  backdrop-filter: blur(10px);
}

.lightbox__panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1400px;
  color: #f4f6fa;
}

.lightbox__header {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  padding: 12px 6px;
}

.lightbox__title {
  display: flex;
  gap: 12px;
  align-items: baseline;
  min-width: 0;
  font-size: 0.9rem;
}

.lightbox__title > span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lightbox__count {
  flex: none;
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.55);
}

.lightbox__tools {
  display: flex;
  gap: 6px;
  align-items: center;
}

.lightbox__tool {
  display: grid;
  width: 38px;
  height: 38px;
  color: rgba(255, 255, 255, 0.78);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  place-items: center;
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease);
}

.lightbox__tool:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.16);
}

.lightbox__stage {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
}

.lightbox__image {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.lightbox__image :deep(.artwork-image) {
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: calc(100dvh - 150px);
  background: transparent;
}

.lightbox__image :deep(.artwork-image__img) {
  object-fit: contain;
}

.lightbox__nav {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: grid;
  width: 46px;
  height: 46px;
  color: rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 50%;
  backdrop-filter: blur(10px);
  place-items: center;
  transform: translateY(-50%);
  transition:
    background-color 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.lightbox__nav:hover {
  background: rgba(255, 255, 255, 0.18);
}

.lightbox__nav--prev {
  left: 2px;
}

.lightbox__nav--next {
  right: 2px;
}

.lightbox__footer {
  display: flex;
  gap: 18px;
  align-items: center;
  padding: 10px 6px max(14px, env(safe-area-inset-bottom));
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.5);
}

.lightbox__footer a {
  margin-left: auto;
  color: rgba(255, 255, 255, 0.75);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.lightbox-enter-active,
.lightbox-leave-active {
  transition: opacity 0.25s var(--ease);
}

.lightbox-enter-from,
.lightbox-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .lightbox__header {
    padding-top: max(10px, env(safe-area-inset-top));
  }

  .lightbox__title {
    font-size: 0.8rem;
  }

  .lightbox__nav {
    width: 40px;
    height: 40px;
  }

  .lightbox__image :deep(.artwork-image) {
    max-height: calc(100dvh - 180px);
  }

  .lightbox__footer {
    flex-wrap: wrap;
    gap: 6px 14px;
  }
}
</style>
