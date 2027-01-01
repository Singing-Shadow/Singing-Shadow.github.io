<script setup lang="ts">
import { ChevronLeft, ChevronRight, ExternalLink, Minus, Plus, X } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch, type CSSProperties } from 'vue'

import ArtworkImage from '@/components/ArtworkImage.vue'
import { useBodyScrollLock } from '@/composables/useBodyScrollLock'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { usePinchZoom } from '@/composables/usePinchZoom'
import { useSearchPalette } from '@/composables/useSearchPalette'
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
/** The clipping viewport (also the pointer / wheel gesture surface). */
const viewport = ref<HTMLElement | null>(null)
/** The transformed wrapper around ArtworkImage — never the image itself. */
const canvas = ref<HTMLElement | null>(null)
const search = useSearchPalette()

const active = computed(() => props.open)
/**
 * The search palette may open above the lightbox (Ctrl/Cmd+K). While it is
 * open, the lightbox's focus trap steps aside so Escape only closes search;
 * it re-arms as soon as the palette closes.
 */
const trapping = computed(() => props.open && !search.isOpen.value)

const current = computed(() => props.images[props.index] ?? props.images[0])
const multiple = computed(() => props.images.length > 1)
const originalUrl = computed(() => (current.value ? assetUrl(current.value.original) : ''))

const zoom = usePinchZoom(viewport, canvas, {
  onSwipe: (direction) => {
    if (direction === 'next') step(1)
    else step(-1)
  },
  onDismiss: () => close(),
})
const {
  transform,
  percent,
  isZoomed,
  canZoomIn,
  canZoomOut,
  gesturing,
  zoomIn,
  zoomOut,
  reset: resetZoom,
} = zoom

const canvasStyle = computed(
  () =>
    ({
      '--lightbox-ratio': current.value ? current.value.width / current.value.height : 1.5,
      transform: transform.value,
    }) as CSSProperties,
)

useBodyScrollLock(active)
useFocusTrap(container, trapping, close)

function close(): void {
  // Whatever happens next (button, Esc, swipe down, backdrop), a reopened
  // lightbox always starts at 1×.
  resetZoom()
  emit('close')
}

function step(delta: number): void {
  if (!multiple.value) return
  // A different image always starts at 1×, even before the parent updates index.
  resetZoom()
  const length = props.images.length
  const next = (props.index + delta + length) % length
  emit('update:index', next)
}

function onKeydown(event: KeyboardEvent): void {
  if (!props.open || search.isOpen.value) return
  // Never steal browser zoom or other Ctrl/Cmd/Alt chords.
  if (event.ctrlKey || event.metaKey || event.altKey) return
  switch (event.key) {
    case 'ArrowLeft':
      event.preventDefault()
      step(-1)
      break
    case 'ArrowRight':
      event.preventDefault()
      step(1)
      break
    case '+':
    case '=':
      event.preventDefault()
      zoomIn()
      break
    case '-':
    case '_':
      event.preventDefault()
      zoomOut()
      break
    case '0':
      event.preventDefault()
      resetZoom()
      break
    default:
      break
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      resetZoom()
      window.addEventListener('keydown', onKeydown)
    } else {
      window.removeEventListener('keydown', onKeydown)
      resetZoom()
    }
  },
  { immediate: true },
)

// The parent can change the image (thumbnails, other controls) without going
// through `step()`, so reset on any index change too.
watch(
  () => props.index,
  () => resetZoom(),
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

            <div
              ref="viewport"
              class="lightbox__image"
              :class="{ 'is-zoomed': isZoomed, 'is-gesturing': gesturing }"
              @pointerdown="zoom.onPointerDown"
              @pointermove="zoom.onPointerMove"
              @pointerup="zoom.onPointerUp"
              @pointercancel="zoom.onPointerCancel"
              @wheel="zoom.onWheel"
              @dblclick="zoom.onDblclick"
              @dragstart.prevent
            >
              <div
                ref="canvas"
                class="lightbox__canvas"
                :class="{ 'is-gesturing': gesturing }"
                :style="canvasStyle"
              >
                <ArtworkImage
                  :key="`${current.original}-${index}`"
                  :image="current"
                  :alt="`${title} 第 ${index + 1} 张`"
                  sizes="90vw"
                  fit="contain"
                  eager
                />
              </div>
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
            <span class="lightbox__dims">{{ current.width }} × {{ current.height }}</span>

            <div class="lightbox__zoom" role="group" aria-label="缩放控制">
              <button
                type="button"
                class="lightbox__zoom-btn"
                aria-label="缩小"
                title="缩小（-）"
                :disabled="!canZoomOut"
                @click="zoomOut()"
              >
                <Minus :size="15" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="lightbox__zoom-value"
                :class="{ 'is-zoomed': isZoomed }"
                :aria-label="`重置缩放，当前 ${percent}%`"
                title="重置缩放（0）"
                @click="resetZoom()"
              >
                {{ percent }}%
              </button>
              <button
                type="button"
                class="lightbox__zoom-btn"
                aria-label="放大"
                title="放大（+）"
                :disabled="!canZoomIn"
                @click="zoomIn()"
              >
                <Plus :size="15" aria-hidden="true" />
              </button>
            </div>

            <span class="lightbox__hint lightbox__hint--desktop">
              <template v-if="multiple">← → 切换 · </template>+ − 0 缩放 · Esc 关闭
            </span>
            <span class="lightbox__hint lightbox__hint--touch">
              <template v-if="multiple">滑动切换 · </template>双击缩放 · 下滑关闭
            </span>

            <a :href="originalUrl" target="_blank" rel="noopener noreferrer">查看原图</a>
          </footer>

          <p class="sr-only" aria-live="polite">
            {{ isZoomed ? `已放大至 ${percent}%` : '已恢复原始大小' }}
          </p>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  /* Above the header / mobile tab bar, below the search palette (250), the
     download dialog (270) and the shortcut help (290). */
  z-index: 240;
  display: flex;
  align-items: stretch;
  justify-content: center;
  padding: clamp(0px, 2vw, 24px);
  overscroll-behavior: contain;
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
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  cursor: zoom-in;
  /* The lightbox owns every touch gesture on the stage: pinch, pan, swipe. */
  touch-action: none;
  overscroll-behavior: contain;
  user-select: none;
  -webkit-user-select: none;
}

.lightbox__image.is-zoomed {
  cursor: grab;
}

.lightbox__image.is-gesturing {
  cursor: grabbing;
}

.lightbox__canvas {
  /* Leave room for the header + footer + overlay padding so the fitted image is
     never clipped by the stage's overflow: hidden. */
  --lightbox-max-height: calc(100vh - 200px);
  --lightbox-max-height: calc(100dvh - 200px);
  position: relative;
  flex: none;
  width: min(100%, calc(var(--lightbox-max-height) * var(--lightbox-ratio, 1.5)));
  max-width: 100%;
  aspect-ratio: var(--lightbox-ratio, 1.5);
  transform-origin: center center;
  transition: transform 0.24s var(--ease);
}

.lightbox__canvas.is-gesturing {
  transition: none;
}

/* ArtworkImage fills the ratio-correct wrapper; the wrapper (not the <img>)
   carries the zoom transform. */
.lightbox__canvas :deep(.artwork-image) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  aspect-ratio: auto !important;
  background: transparent;
}

.lightbox__canvas :deep(.artwork-image__img) {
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
  flex-wrap: wrap;
  gap: 10px 18px;
  align-items: center;
  padding: 10px 6px max(14px, env(safe-area-inset-bottom));
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.55);
}

.lightbox__dims {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.lightbox__zoom {
  display: inline-flex;
  gap: 2px;
  align-items: center;
  padding: 3px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: var(--radius-full);
  backdrop-filter: blur(10px);
}

.lightbox__zoom-btn {
  display: grid;
  width: 30px;
  height: 30px;
  color: rgba(255, 255, 255, 0.82);
  border-radius: 50%;
  place-items: center;
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease),
    opacity 0.2s var(--ease);
}

.lightbox__zoom-btn:hover:not(:disabled) {
  color: #fff;
  background: rgba(255, 255, 255, 0.14);
}

.lightbox__zoom-btn:disabled {
  cursor: not-allowed;
  opacity: 0.32;
}

.lightbox__zoom-value {
  min-width: 54px;
  height: 30px;
  padding: 0 8px;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.72);
  border-radius: var(--radius-full);
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease);
}

.lightbox__zoom-value:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.1);
}

.lightbox__zoom-value.is-zoomed {
  color: #fff;
  background: rgba(255, 255, 255, 0.16);
}

.lightbox__hint {
  color: rgba(255, 255, 255, 0.5);
}

.lightbox__hint--touch {
  display: none;
}

.lightbox__footer a {
  margin-left: auto;
  color: rgba(255, 255, 255, 0.75);
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (hover: none), (pointer: coarse) {
  .lightbox__hint--desktop {
    display: none;
  }

  .lightbox__hint--touch {
    display: inline;
  }
}

/* On a dark backdrop the brand-coloured global focus ring is too dim. */
.lightbox__tool:focus-visible,
.lightbox__nav:focus-visible,
.lightbox__zoom-btn:focus-visible,
.lightbox__zoom-value:focus-visible,
.lightbox__footer a:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.88);
  outline-offset: 2px;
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

  .lightbox__canvas {
    --lightbox-max-height: calc(100vh - 220px);
    --lightbox-max-height: calc(100dvh - 220px);
  }

  .lightbox__footer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px 12px;
    align-items: center;
    padding-bottom: max(14px, env(safe-area-inset-bottom));
  }

  .lightbox__dims {
    grid-row: 1;
    grid-column: 1;
  }

  .lightbox__zoom {
    grid-row: 1;
    grid-column: 2;
    justify-self: end;
  }

  .lightbox__hint {
    grid-row: 2;
    grid-column: 1;
    align-self: center;
  }

  .lightbox__footer a {
    grid-row: 2;
    grid-column: 2;
    justify-self: end;
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lightbox__canvas {
    transition: none;
  }
}
</style>
