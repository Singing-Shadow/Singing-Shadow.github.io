<script setup lang="ts">
import {
  ArrowRight,
  Compass,
  Image as ImageIcon,
  Keyboard,
  Maximize2,
  Smartphone,
  X,
} from '@lucide/vue'
import { ref, type Component } from 'vue'

import { useBodyScrollLock } from '@/composables/useBodyScrollLock'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { isMacPlatform } from '@/composables/useShortcuts'

interface ShortcutRow {
  label: string
  /** Keycaps pressed together (or one after another when `sequence` is true). */
  caps: string[]
  /** Alternative keycaps for the same action, shown after “或”. */
  alternatives?: string[][]
  sequence?: boolean
  /** Renders the keycaps as gesture pills instead of keyboard keys. */
  gesture?: boolean
  note?: string
}

interface ShortcutGroup {
  id: string
  title: string
  description: string
  icon: Component
  rows: ShortcutRow[]
  tip?: string
}

function buildGroups(modKey: string): ShortcutGroup[] {
  return [
    {
      id: 'global',
      title: '全局',
      description: '任何页面都可以使用',
      icon: Compass,
      rows: [
        { label: '打开 / 关闭搜索', caps: [modKey, 'K'] },
        { label: '打开 / 关闭本面板', caps: ['?'], note: 'Shift + /' },
        { label: '回到首页', caps: ['G', 'H'], sequence: true },
        { label: '打开画廊', caps: ['G', 'G'], sequence: true },
        { label: '打开排行榜', caps: ['G', 'R'], sequence: true },
        { label: '打开总目录', caps: ['G', 'C'], sequence: true },
        { label: '打开我的收藏', caps: ['G', 'F'], sequence: true },
        { label: '打开关于本站', caps: ['G', 'A'], sequence: true },
        { label: '下一个主题', caps: ['T'] },
        { label: '上一个主题', caps: ['Shift', 'T'] },
        { label: '关闭当前弹层', caps: ['Esc'] },
      ],
      tip: 'G 序列需在 1.2 秒内按下第二个键。输入文字或弹层打开时，只有搜索快捷键保留。',
    },
    {
      id: 'work',
      title: '作品页',
      description: '欣赏单幅作品时',
      icon: ImageIcon,
      rows: [
        { label: '下一幅作品', caps: ['J'] },
        { label: '上一幅作品', caps: ['K'] },
        { label: '下一张图片', caps: [']'], note: '多图作品内循环' },
        { label: '上一张图片', caps: ['['] },
        { label: '下一张图片（单图时下一幅）', caps: ['→'] },
        { label: '上一张图片（单图时上一幅）', caps: ['←'] },
        { label: '收藏 / 取消收藏', caps: ['F'] },
        { label: '打开大图', caps: ['L'] },
        { label: '下载原图', caps: ['D'] },
      ],
      tip: 'J / K 按作品顺序切换。在首张或末张图片上继续滑动，会切到相邻作品。',
    },
    {
      id: 'lightbox',
      title: '灯箱',
      description: '查看大图时',
      icon: Maximize2,
      rows: [
        { label: '上一张', caps: ['←'] },
        { label: '下一张', caps: ['→'] },
        { label: '放大', caps: ['+'], alternatives: [['=']] },
        { label: '缩小', caps: ['-'] },
        { label: '重置缩放', caps: ['0'] },
        { label: '滚轮缩放', caps: ['滚轮'], gesture: true, note: '普通滚轮与 Ctrl + 滚轮均可' },
        { label: '双击缩放', caps: ['双击'], gesture: true, note: '在 1× 与 2× 之间切换' },
        { label: '放大后拖动平移', caps: ['拖动'], gesture: true },
        { label: '关闭大图', caps: ['Esc'] },
      ],
      tip: '切换图片或关闭灯箱时，缩放与位移会自动重置。',
    },
    {
      id: 'touch',
      title: '移动手势',
      description: '手机与平板上的触控手势',
      icon: Smartphone,
      rows: [
        {
          label: '作品页 · 切换图片',
          caps: ['左右滑动'],
          gesture: true,
          note: '主图区域；到首尾时切换相邻作品',
        },
        { label: '作品页 · 切换作品', caps: ['左右滑动'], gesture: true, note: '单图作品' },
        { label: '灯箱 · 上一张 / 下一张', caps: ['左右滑动'], gesture: true },
        {
          label: '灯箱 · 关闭大图',
          caps: ['下滑'],
          gesture: true,
          note: '放大状态下优先平移，不会误关',
        },
        { label: '灯箱 · 放大 / 缩小', caps: ['双指捏合'], gesture: true },
        { label: '灯箱 · 1× ↔ 2×', caps: ['双击'], gesture: true, note: '围绕双击位置缩放' },
        { label: '灯箱 · 平移局部', caps: ['拖动'], gesture: true, note: '放大之后' },
        {
          label: '排行榜 · 切换榜单',
          caps: ['左右滑动'],
          gesture: true,
          note: '内容区；横向滚动区域不响应',
        },
      ],
      tip: '手势以横向或纵向为主才会生效，正常的上下滚动不会被拦截。',
    },
  ]
}

const isMac = isMacPlatform()
/** Primary modifier label for the current platform (⌘ on Apple devices, Ctrl elsewhere). */
const modKey = isMac ? '⌘' : 'Ctrl'
const groups = buildGroups(modKey)

const { isOpen: open, close } = useShortcutHelp()
const container = ref<HTMLElement | null>(null)

useBodyScrollLock(open)
useFocusTrap(container, open, close)
</script>

<template>
  <Teleport to="body">
    <Transition name="shortcut-help">
      <div v-if="open" class="shortcut-help" @click.self="close">
        <section
          ref="container"
          class="shortcut-help__panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcut-help-title"
          aria-describedby="shortcut-help-desc"
          tabindex="-1"
        >
          <span class="shortcut-help__grabber" aria-hidden="true"></span>

          <header class="shortcut-help__header">
            <div class="shortcut-help__heading">
              <span class="shortcut-help__eyebrow">
                <Keyboard :size="14" aria-hidden="true" />
                Keyboard &amp; gestures
              </span>
              <h2 id="shortcut-help-title" class="shortcut-help__title">快捷键与手势</h2>
              <p id="shortcut-help-desc" class="shortcut-help__lead">
                从搜索到灯箱，从键盘到指尖。不用鼠标，也能把整个画廊逛完。
              </p>
            </div>
            <button
              type="button"
              class="shortcut-help__close"
              aria-label="关闭快捷键帮助"
              data-autofocus
              @click="close"
            >
              <X :size="18" aria-hidden="true" />
            </button>
          </header>

          <div class="shortcut-help__body">
            <section
              v-for="group in groups"
              :key="group.id"
              class="shortcut-help__group"
              :aria-labelledby="`shortcut-group-${group.id}`"
            >
              <header class="shortcut-help__group-head">
                <span class="shortcut-help__group-icon" aria-hidden="true">
                  <component :is="group.icon" :size="16" />
                </span>
                <div>
                  <h3 :id="`shortcut-group-${group.id}`" class="shortcut-help__group-title">
                    {{ group.title }}
                  </h3>
                  <p class="shortcut-help__group-desc">{{ group.description }}</p>
                </div>
              </header>

              <ul class="shortcut-help__list">
                <li v-for="row in group.rows" :key="row.label" class="shortcut-help__row">
                  <span class="shortcut-help__label">
                    {{ row.label }}
                    <span v-if="row.note" class="shortcut-help__note">{{ row.note }}</span>
                  </span>
                  <span class="shortcut-help__keys">
                    <template v-for="(cap, index) in row.caps" :key="`${cap}-${index}`">
                      <span
                        v-if="row.sequence && index > 0"
                        class="shortcut-help__join shortcut-help__join--seq"
                        aria-hidden="true"
                      >
                        <ArrowRight :size="11" />
                      </span>
                      <span
                        v-else-if="!row.sequence && index > 0"
                        class="shortcut-help__join"
                        aria-hidden="true"
                      >
                        +
                      </span>
                      <kbd
                        class="shortcut-help__kbd"
                        :class="{ 'shortcut-help__kbd--gesture': row.gesture }"
                      >
                        {{ cap }}
                      </kbd>
                    </template>
                    <template
                      v-for="(alternative, altIndex) in row.alternatives ?? []"
                      :key="`alt-${altIndex}`"
                    >
                      <span class="shortcut-help__or">或</span>
                      <template
                        v-for="(cap, index) in alternative"
                        :key="`alt-${altIndex}-${cap}-${index}`"
                      >
                        <span v-if="index > 0" class="shortcut-help__join" aria-hidden="true">
                          +
                        </span>
                        <kbd
                          class="shortcut-help__kbd"
                          :class="{ 'shortcut-help__kbd--gesture': row.gesture }"
                        >
                          {{ cap }}
                        </kbd>
                      </template>
                    </template>
                  </span>
                </li>
              </ul>

              <p v-if="group.tip" class="shortcut-help__tip">{{ group.tip }}</p>
            </section>
          </div>

          <footer class="shortcut-help__footer">
            <p class="shortcut-help__footer-text">
              输入框中输入文字时，除 <kbd>{{ modKey }}</kbd> + <kbd>K</kbd> 外不会触发快捷键。
            </p>
            <button type="button" class="btn btn--soft btn--sm shortcut-help__done" @click="close">
              知道了
            </button>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.shortcut-help {
  position: fixed;
  inset: 0;
  z-index: 290;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(16px, 4vh, 44px) clamp(14px, 4vw, 40px);
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--overlay);
  backdrop-filter: blur(10px);
}

.shortcut-help__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(100%, 1000px);
  max-height: min(88vh, 900px);
  max-height: min(88dvh, 900px);
  overflow: hidden;
  color: var(--ink);
  background:
    radial-gradient(
      90% 70% at 100% 0%,
      color-mix(in srgb, var(--brand-soft) 68%, transparent),
      transparent 62%
    ),
    var(--surface);
  border: 1px solid color-mix(in srgb, var(--line-strong) 72%, var(--brand) 28%);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
  outline: none;
}

.shortcut-help__grabber {
  display: none;
}

.shortcut-help__header {
  display: flex;
  flex: none;
  gap: 20px;
  align-items: flex-start;
  justify-content: space-between;
  padding: clamp(20px, 3vw, 30px) clamp(20px, 3.2vw, 36px) clamp(16px, 2.2vw, 22px);
  border-bottom: 1px solid var(--line);
}

.shortcut-help__heading {
  min-width: 0;
}

.shortcut-help__eyebrow {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 4px 10px 4px 8px;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: var(--brand-ink);
  text-transform: uppercase;
  background: var(--brand-soft);
  border: 1px solid color-mix(in srgb, var(--brand) 16%, transparent);
  border-radius: var(--radius-full);
}

.shortcut-help__title {
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 3.2vw, 2.3rem);
  font-weight: 650;
  line-height: 1.15;
  letter-spacing: -0.01em;
}

.shortcut-help__lead {
  max-width: 46ch;
  margin-top: 8px;
  font-size: 0.82rem;
  line-height: 1.65;
  color: var(--muted);
}

.shortcut-help__close {
  display: grid;
  flex: none;
  width: 38px;
  height: 38px;
  color: var(--muted);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 50%;
  box-shadow: var(--shadow-xs);
  place-items: center;
  transition:
    color 0.2s var(--ease),
    background-color 0.2s var(--ease),
    border-color 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.shortcut-help__close:hover {
  color: var(--ink);
  background: var(--bg-subtle);
  border-color: var(--line-strong);
  transform: rotate(6deg);
}

.shortcut-help__body {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  min-height: 0;
  gap: clamp(12px, 1.6vw, 18px);
  padding: clamp(16px, 2.4vw, 24px) clamp(20px, 3.2vw, 36px);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}

.shortcut-help__group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 16px 18px 14px;
  background: color-mix(in srgb, var(--surface-2) 70%, var(--surface));
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.shortcut-help__group-head {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--line-strong);
}

.shortcut-help__group-icon {
  display: grid;
  flex: none;
  width: 32px;
  height: 32px;
  color: var(--brand-ink);
  background: var(--brand-soft);
  border-radius: 10px;
  place-items: center;
}

.shortcut-help__group-title {
  font-family: var(--font-ui);
  font-size: 0.92rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--ink);
}

.shortcut-help__group-desc {
  margin-top: 2px;
  font-size: 0.68rem;
  line-height: 1.5;
  color: var(--faint);
}

.shortcut-help__list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.shortcut-help__row {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 7px 0;
  border-bottom: 1px dashed color-mix(in srgb, var(--line) 75%, transparent);
}

.shortcut-help__row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.shortcut-help__label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  font-size: 0.82rem;
  line-height: 1.45;
  color: var(--ink-2);
}

.shortcut-help__note {
  font-size: 0.65rem;
  line-height: 1.5;
  color: var(--faint);
}

.shortcut-help__keys {
  display: inline-flex;
  flex: none;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
  justify-content: flex-end;
  max-width: 66%;
}

.shortcut-help__kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 26px;
  padding: 0 7px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1;
  color: var(--ink);
  white-space: nowrap;
  background: linear-gradient(180deg, var(--surface) 0%, var(--bg-subtle) 100%);
  border: 1px solid var(--line-strong);
  border-bottom-width: 2px;
  border-radius: 7px;
  box-shadow: 0 1px 0 color-mix(in srgb, var(--ink) 5%, transparent);
}

.shortcut-help__kbd--gesture {
  height: 24px;
  padding: 0 9px;
  font-family: var(--font-ui);
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--brand-ink);
  background: var(--brand-softer);
  border-color: color-mix(in srgb, var(--brand) 22%, var(--line));
  border-bottom-width: 1px;
  border-radius: var(--radius-full);
}

.shortcut-help__join {
  display: inline-flex;
  align-items: center;
  font-size: 0.66rem;
  line-height: 1;
  color: var(--faint);
}

.shortcut-help__join--seq {
  color: var(--brand-ink);
}

.shortcut-help__or {
  margin: 0 1px;
  font-size: 0.64rem;
  color: var(--faint);
}

.shortcut-help__tip {
  padding-top: 10px;
  margin-top: auto;
  font-size: 0.66rem;
  line-height: 1.65;
  color: var(--faint);
  border-top: 1px dashed var(--line);
}

.shortcut-help__footer {
  display: flex;
  flex: none;
  gap: 14px;
  align-items: center;
  justify-content: space-between;
  padding: 14px clamp(20px, 3.2vw, 36px) max(16px, env(safe-area-inset-bottom));
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  border-top: 1px solid var(--line);
}

.shortcut-help__footer-text {
  margin: 0;
  font-size: 0.7rem;
  line-height: 1.6;
  color: var(--faint);
}

.shortcut-help__footer-text kbd {
  padding: 1px 5px;
  font-family: var(--font-mono);
  font-size: 0.64rem;
  color: var(--ink-2);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: 5px;
}

.shortcut-help__done {
  flex: none;
}

.shortcut-help-enter-active,
.shortcut-help-leave-active {
  transition: opacity 0.24s var(--ease);
}

.shortcut-help-enter-active .shortcut-help__panel,
.shortcut-help-leave-active .shortcut-help__panel {
  transition:
    transform 0.28s var(--ease),
    opacity 0.24s var(--ease);
}

.shortcut-help-enter-from,
.shortcut-help-leave-to {
  opacity: 0;
}

.shortcut-help-enter-from .shortcut-help__panel,
.shortcut-help-leave-to .shortcut-help__panel {
  opacity: 0;
  transform: translateY(14px) scale(0.985);
}

@media (max-width: 900px) {
  .shortcut-help__panel {
    max-height: min(90vh, 900px);
    max-height: min(90dvh, 900px);
  }

  .shortcut-help__body {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .shortcut-help {
    align-items: flex-end;
    padding: 6dvh 0 0;
  }

  .shortcut-help__panel {
    width: 100%;
    max-height: 94vh;
    max-height: 94dvh;
    border-bottom: 0;
    border-radius: 24px 24px 0 0;
  }

  .shortcut-help__grabber {
    display: block;
    flex: none;
    width: 40px;
    height: 4px;
    margin: 10px auto 0;
    background: var(--line-strong);
    border-radius: var(--radius-full);
  }

  .shortcut-help__header {
    gap: 12px;
    padding: 12px 18px 14px;
  }

  .shortcut-help__title {
    margin-top: 8px;
    font-size: 1.5rem;
  }

  .shortcut-help__lead {
    font-size: 0.76rem;
  }

  .shortcut-help__close {
    width: 34px;
    height: 34px;
  }

  .shortcut-help__body {
    padding: 14px 16px 16px;
  }

  .shortcut-help__group {
    padding: 14px 14px 12px;
  }

  .shortcut-help__footer {
    flex-wrap: wrap;
    gap: 8px 12px;
    padding: 12px 16px max(14px, env(safe-area-inset-bottom));
  }

  .shortcut-help__footer-text {
    flex: 1 1 200px;
  }

  .shortcut-help__done {
    margin-left: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .shortcut-help-enter-active,
  .shortcut-help-leave-active,
  .shortcut-help-enter-active .shortcut-help__panel,
  .shortcut-help-leave-active .shortcut-help__panel {
    transition: none;
  }
}
</style>
