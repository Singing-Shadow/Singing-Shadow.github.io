<script setup lang="ts">
import { ArrowRight, Search, Shuffle, X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { useSearchPalette } from '@/composables/useSearchPalette'
import { assetUrl } from '@/lib/asset'
import { pickRandomArtwork } from '@/lib/random'

interface Tip {
  message: string
  secondary:
    | { label: string; to: string; action?: undefined }
    | { label: string; action: 'search'; to?: undefined }
}

const route = useRoute()
const router = useRouter()
const search = useSearchPalette()
const open = ref(false)

const TIPS: Record<string, Tip> = {
  home: {
    message:
      '今天想从哪里开始？让我替你抽一幅，或者直接去画廊慢慢翻。按 ? 可以看全部快捷键与手势。',
    secondary: { label: '打开搜索', action: 'search' },
  },
  gallery: {
    message: '图太多挑花眼？按 / 直接搜，或 Ctrl K 全局搜作者和标签；手机上可以左右滑筛选条。',
    secondary: { label: '去排行榜', to: '/ranking' },
  },
  ranking: {
    message: '收藏榜看长期口碑，点赞榜看当下心动；别只看第一名。',
    secondary: { label: '去画廊', to: '/gallery' },
  },
  favorites: {
    message: '喜欢的画都在这里。把鼠标移到卡片上，可以点图钉把它们置顶。',
    secondary: { label: '去画廊', to: '/gallery' },
  },
  work: {
    message: '按 ← → 可以换图或换作品；大图里双击或捏合放大，左右滑动切图、下滑关闭。',
    secondary: { label: '打开搜索', action: 'search' },
  },
  author: {
    message: '这位画师的其他作品都在这儿了；点系列标签还能顺藤摸瓜。',
    secondary: { label: '回画廊', to: '/gallery' },
  },
  series: {
    message: '同一个系列放在一起，气质会变得很清楚。慢慢看。',
    secondary: { label: '回画廊', to: '/gallery' },
  },
  catalog: {
    message: '这是纯文本总目录。网络不好、只想找名字的时候，从这里翻最快。',
    secondary: { label: '打开搜索', action: 'search' },
  },
  about: {
    message: '这里放着 Pising 的来历和 VIIM 的自我介绍；想看画的话，回画廊就好。',
    secondary: { label: '去画廊', to: '/gallery' },
  },
  'not-found': {
    message: '这一页确实不在了。别急，我带你随机挑一幅，或者去画廊重新开始。',
    secondary: { label: '去画廊', to: '/gallery' },
  },
}

const tip = computed<Tip>(() => TIPS[String(route.name ?? '')] ?? TIPS.home!)
const routeWorkId = computed(() => {
  const id = Number(route.params.id)
  return route.name === 'work' && Number.isFinite(id) ? id : undefined
})

function close(): void {
  open.value = false
}

function randomPick(): void {
  const next = pickRandomArtwork(routeWorkId.value)
  close()
  void router.push({ name: 'work', params: { id: next.id } })
}

function runSecondary(): void {
  const action = tip.value.secondary
  close()
  if (action.action === 'search') {
    search.open()
    return
  }
  if (action.to) void router.push(action.to)
}

function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    close()
    document.querySelector<HTMLButtonElement>('.mascot-guide__trigger')?.focus()
  }
}

onMounted(() => document.addEventListener('keydown', onDocumentKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onDocumentKeydown))
</script>

<template>
  <div class="mascot-guide">
    <Transition name="mascot-pop">
      <section
        v-if="open"
        id="mascot-guide-panel"
        class="mascot-guide__panel"
        role="dialog"
        aria-label="VIIM 引路"
      >
        <header class="mascot-guide__head">
          <img
            class="mascot-guide__avatar"
            :src="assetUrl('brand/partner-93.webp')"
            alt="看板娘 VIIM"
            width="72"
            height="72"
          />
          <div>
            <p class="eyebrow">Pising guide</p>
            <h2>VIIM <span>· 引路人</span></h2>
          </div>
          <button
            type="button"
            class="mascot-guide__close"
            aria-label="关闭 VIIM 引路"
            @click="close"
          >
            <X :size="16" aria-hidden="true" />
          </button>
        </header>

        <p class="mascot-guide__message">{{ tip.message }}</p>

        <div class="mascot-guide__actions">
          <button type="button" class="btn btn--primary btn--sm" @click="randomPick">
            <Shuffle :size="14" aria-hidden="true" />
            让 VIIM 随机选一幅
          </button>
          <button type="button" class="btn btn--ghost btn--sm" @click="runSecondary">
            <Search v-if="tip.secondary.action === 'search'" :size="14" aria-hidden="true" />
            <ArrowRight v-else :size="14" aria-hidden="true" />
            {{ tip.secondary.label }}
          </button>
        </div>

        <RouterLink to="/about#mascot" class="mascot-guide__about" @click="close">
          VIIM 是谁？去关于页看看
          <ArrowRight :size="13" aria-hidden="true" />
        </RouterLink>
      </section>
    </Transition>

    <button
      type="button"
      class="mascot-guide__trigger"
      :aria-expanded="open"
      aria-controls="mascot-guide-panel"
      :aria-label="open ? '关闭 VIIM 引路' : '打开 VIIM 引路'"
      @click="open = !open"
    >
      <img :src="assetUrl('brand/partner-93.webp')" alt="" width="64" height="64" />
      <span class="mascot-guide__trigger-label">VIIM</span>
    </button>
  </div>
</template>

<style scoped>
.mascot-guide {
  position: fixed;
  bottom: max(20px, env(safe-area-inset-bottom));
  left: max(20px, env(safe-area-inset-left));
  z-index: 45;
}

.mascot-guide__trigger {
  position: relative;
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 4px 10px 4px 4px;
  color: var(--ink);
  background: var(--surface-glass);
  border: 1px solid color-mix(in srgb, var(--brand) 22%, var(--line));
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(12px);
  transition:
    transform 0.2s var(--ease),
    box-shadow 0.2s var(--ease);
}

.mascot-guide__trigger:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.mascot-guide__trigger img {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 50%;
  background: var(--brand-softer);
}

.mascot-guide__trigger-label {
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.mascot-guide__trigger::after {
  position: absolute;
  top: 3px;
  right: 2px;
  width: 9px;
  height: 9px;
  content: '';
  background: var(--brand);
  border: 2px solid var(--surface);
  border-radius: 50%;
}

.mascot-guide__panel {
  width: min(340px, calc(100vw - 32px));
  padding: 16px;
  margin-bottom: 10px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}

.mascot-guide__head {
  display: flex;
  gap: 10px;
  align-items: center;
}

.mascot-guide__avatar {
  width: 46px;
  height: 46px;
  object-fit: cover;
  background: var(--brand-softer);
  border: 1px solid color-mix(in srgb, var(--brand) 20%, var(--line));
  border-radius: 50%;
}

.mascot-guide__head .eyebrow {
  font-size: 0.56rem;
}

.mascot-guide__head h2 {
  margin-top: 2px;
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 600;
}

.mascot-guide__head h2 span {
  font-size: 0.68rem;
  font-weight: 500;
  color: var(--muted);
}

.mascot-guide__close {
  display: grid;
  width: 28px;
  height: 28px;
  margin-left: auto;
  color: var(--faint);
  border-radius: 50%;
  place-items: center;
}

.mascot-guide__close:hover {
  color: var(--ink);
  background: var(--bg-subtle);
}

.mascot-guide__message {
  margin-top: 12px;
  font-size: 0.8rem;
  line-height: 1.7;
  color: var(--ink-2);
}

.mascot-guide__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 14px;
}

.mascot-guide__about {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  margin-top: 12px;
  font-size: 0.68rem;
  color: var(--brand-ink);
}

.mascot-guide__about:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-width: 560px) {
  .mascot-guide {
    left: max(12px, env(safe-area-inset-left));
  }

  .mascot-guide__trigger {
    padding: 4px;
  }

  .mascot-guide__trigger-label {
    display: none;
  }

  .mascot-guide__panel {
    margin-bottom: 8px;
  }
}

@media (max-width: 900px) {
  .mascot-guide {
    bottom: calc(var(--tabbar-clearance, 0px) + 12px + env(safe-area-inset-bottom));
    left: max(14px, env(safe-area-inset-left));
  }

  .mascot-guide__trigger {
    min-height: 48px;
    padding: 4px 12px 4px 4px;
  }

  .mascot-guide__trigger img {
    width: 44px;
    height: 44px;
  }

  .mascot-guide__panel {
    width: min(346px, calc(100vw - 28px - env(safe-area-inset-left)));
    max-height: calc(100dvh - var(--tabbar-clearance, 0px) - 128px);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .mascot-guide__close {
    width: 36px;
    height: 36px;
  }
}

@media (max-width: 560px) {
  .mascot-guide__trigger {
    padding: 4px;
  }

  .mascot-guide__trigger-label {
    display: none;
  }
}

@media (orientation: landscape) and (max-height: 620px) {
  .mascot-guide__panel {
    max-height: calc(100dvh - var(--tabbar-clearance, 0px) - 96px);
  }
}

@media print {
  .mascot-guide {
    display: none;
  }
}
</style>
