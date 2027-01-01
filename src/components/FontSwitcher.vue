<script setup lang="ts">
import { Check, Type } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import {
  FONT_OPTIONS,
  FONT_PRESETS,
  useFont,
  type FontChoice,
  type FontPreset,
} from '@/composables/useFont'

const { uiFont, displayFont, activePreset, setUiFont, setDisplayFont, applyPreset } = useFont()
const route = useRoute()
const root = ref<HTMLElement | null>(null)
const open = ref(false)

const uiOption = computed(() => FONT_OPTIONS.find((item) => item.value === uiFont.value)!)
const displayOption = computed(() => FONT_OPTIONS.find((item) => item.value === displayFont.value)!)
const triggerLabel = computed(
  () => `字体：标题${displayOption.value.label}，正文${uiOption.value.label}`,
)

function chooseUi(value: FontChoice): void {
  setUiFont(value)
}

function chooseDisplay(value: FontChoice): void {
  setDisplayFont(value)
}

function choosePreset(preset: FontPreset): void {
  applyPreset(preset)
  open.value = false
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!open.value) return
  if (!root.value?.contains(event.target as Node)) open.value = false
}

function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    open.value = false
    root.value?.querySelector<HTMLButtonElement>('.font-switcher')?.focus()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onDocumentKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onDocumentKeydown)
})

watch(
  () => route?.fullPath,
  () => {
    open.value = false
  },
)
</script>

<template>
  <div ref="root" class="font-switcher-wrap">
    <button
      type="button"
      class="font-switcher"
      :title="triggerLabel"
      :aria-label="`${triggerLabel}，打开字体菜单`"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="open = !open"
    >
      <Type :size="18" :stroke-width="1.8" aria-hidden="true" />
    </button>

    <Transition name="fade">
      <div v-if="open" class="font-menu" role="dialog" aria-label="字体搭配">
        <div class="font-menu__head">
          <div>
            <p class="font-menu__title">字体搭配</p>
            <p class="font-menu__sub">标题与正文可以分开选择，共 36 种组合。</p>
          </div>
          <span class="font-menu__badge">{{ activePreset ? '预设' : '自定义' }}</span>
        </div>

        <div class="font-menu__presets" aria-label="快速搭配">
          <button
            v-for="preset in FONT_PRESETS"
            :key="preset.id"
            type="button"
            class="font-menu__preset"
            :class="{ 'is-active': activePreset === preset.id }"
            :aria-pressed="activePreset === preset.id"
            @click="choosePreset(preset)"
          >
            {{ preset.label }}
          </button>
        </div>

        <fieldset class="font-menu__group">
          <legend>标题字体</legend>
          <div class="font-menu__grid">
            <button
              v-for="option in FONT_OPTIONS"
              :key="`display-${option.value}`"
              type="button"
              class="font-menu__option"
              :class="{ 'is-active': displayFont === option.value }"
              :aria-pressed="displayFont === option.value"
              :title="option.hint"
              @click="chooseDisplay(option.value)"
            >
              <span class="font-menu__sample" :style="{ fontFamily: option.cssVar }">
                {{ option.label }}
              </span>
              <Check
                v-if="displayFont === option.value"
                :size="12"
                class="font-menu__check"
                aria-hidden="true"
              />
            </button>
          </div>
        </fieldset>

        <fieldset class="font-menu__group">
          <legend>正文字体</legend>
          <div class="font-menu__grid">
            <button
              v-for="option in FONT_OPTIONS"
              :key="`ui-${option.value}`"
              type="button"
              class="font-menu__option"
              :class="{ 'is-active': uiFont === option.value }"
              :aria-pressed="uiFont === option.value"
              :title="option.hint"
              @click="chooseUi(option.value)"
            >
              <span class="font-menu__sample" :style="{ fontFamily: option.cssVar }">
                {{ option.label }}
              </span>
              <Check
                v-if="uiFont === option.value"
                :size="12"
                class="font-menu__check"
                aria-hidden="true"
              />
            </button>
          </div>
        </fieldset>

        <div
          class="font-menu__preview"
          :style="{
            '--preview-display': displayOption.cssVar,
            '--preview-ui': uiOption.cssVar,
          }"
        >
          <strong>把喜欢的画，收进一座小小的美术馆。</strong>
          <p>Pising · 私选插画收藏馆 — 浏览、筛选与收藏，安静地看画。</p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.font-switcher-wrap {
  position: relative;
}

.font-switcher {
  display: inline-grid;
  width: 40px;
  height: 40px;
  color: var(--ink-2);
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  place-items: center;
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease);
}

.font-switcher:hover,
.font-switcher[aria-expanded='true'] {
  color: var(--ink);
  background: var(--bg-subtle);
  border-color: var(--line);
}

.font-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 80;
  width: 330px;
  max-height: min(78vh, 620px);
  padding: 14px;
  overflow: auto;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}

.font-menu__head {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
}

.font-menu__title {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--ink);
}

.font-menu__sub {
  margin-top: 2px;
  font-size: 0.64rem;
  line-height: 1.5;
  color: var(--faint);
}

.font-menu__badge {
  flex: none;
  padding: 3px 7px;
  font-size: 0.58rem;
  font-weight: 650;
  color: var(--brand-ink);
  background: var(--brand-softer);
  border: 1px solid color-mix(in srgb, var(--brand) 14%, var(--line));
  border-radius: var(--radius-full);
}

.font-menu__presets {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 10px;
}

.font-menu__preset {
  padding: 5px 9px;
  font-size: 0.68rem;
  color: var(--muted);
  background: var(--bg-subtle);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  transition:
    color 0.15s var(--ease),
    background-color 0.15s var(--ease),
    border-color 0.15s var(--ease);
}

.font-menu__preset:hover {
  color: var(--ink);
}

.font-menu__preset.is-active {
  color: var(--brand-ink);
  background: var(--brand-soft);
  border-color: color-mix(in srgb, var(--brand) 22%, var(--line));
}

.font-menu__group {
  padding: 0;
  margin: 12px 0 0;
  border: 0;
}

.font-menu__group legend {
  padding: 0;
  margin-bottom: 6px;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--faint);
  text-transform: uppercase;
}

.font-menu__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}

.font-menu__option {
  position: relative;
  display: flex;
  gap: 4px;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  padding: 7px 7px;
  color: var(--muted);
  text-align: left;
  border: 1px solid var(--line);
  border-radius: var(--radius-xs);
  transition:
    color 0.15s var(--ease),
    background-color 0.15s var(--ease),
    border-color 0.15s var(--ease);
}

.font-menu__option:hover {
  color: var(--ink);
  border-color: var(--line-strong);
}

.font-menu__option.is-active {
  color: var(--ink);
  background: var(--brand-softer);
  border-color: color-mix(in srgb, var(--brand) 38%, var(--line));
}

.font-menu__sample {
  overflow: hidden;
  font-size: 0.72rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.font-menu__check {
  flex: none;
  color: var(--brand-ink);
}

.font-menu__preview {
  padding: 12px;
  margin-top: 12px;
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
}

.font-menu__preview strong {
  display: block;
  overflow: hidden;
  font-family: var(--preview-display);
  font-size: 1.12rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.font-menu__preview p {
  margin-top: 4px;
  overflow: hidden;
  font-family: var(--preview-ui);
  font-size: 0.7rem;
  line-height: 1.6;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 640px) {
  .font-menu {
    position: fixed;
    top: calc(var(--header-height) + 6px);
    right: max(12px, env(safe-area-inset-right));
    left: max(12px, env(safe-area-inset-left));
    z-index: 95;
    width: auto;
    max-height: calc(100dvh - var(--header-height) - 24px);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    overscroll-behavior: contain;
  }

  .font-menu__preset {
    min-height: 36px;
    padding: 6px 12px;
  }

  .font-menu__option {
    min-height: 44px;
  }
}

@media (max-width: 900px) {
  .font-switcher {
    width: 44px;
    height: 44px;
  }
}
</style>
