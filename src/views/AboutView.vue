<script setup lang="ts">
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Code2,
  FileJson,
  Heart,
  Images,
  Keyboard,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from '@lucide/vue'
import { RouterLink } from 'vue-router'

import { usePageMeta } from '@/composables/usePageMeta'
import { useShortcutHelp } from '@/composables/useShortcutHelp'
import { authors, series, stats } from '@/data/catalog'
import { SITE } from '@/data/site'
import { assetUrl } from '@/lib/asset'
import { formatBuildTime } from '@/lib/format'

const BUILD_TIME = __BUILD_TIME__
const COMMIT_SHA = __COMMIT_SHA__
const shortcutHelp = useShortcutHelp()

function openShortcutHelp(): void {
  shortcutHelp.open()
}

usePageMeta({
  title: '关于',
  description: 'Pising 的来历、设计、技术栈与作品版权说明。一座私人的插画收藏馆。',
  path: '/about',
})

const tech = [
  { icon: Code2, title: 'Vue 3 + TypeScript', note: '组合式 API、严格类型、按路由拆分。' },
  { icon: RefreshCw, title: 'Vite', note: '快速开发与静态构建，产物直接部署到 GitHub Pages。' },
  {
    icon: ShieldCheck,
    title: 'Vitest + GitHub Actions',
    note: '单元与组件测试、lint、类型检查、自动部署。',
  },
  {
    icon: Images,
    title: '响应式图像管线',
    note: 'Python + Pillow 生成多尺寸 WebP、LQIP 与 OG 封面。',
  },
  { icon: FileJson, title: '无后端', note: '作品目录是构建期 JSON，搜索与收藏在浏览器内完成。' },
  {
    icon: Sparkles,
    title: '细节',
    note: '8 套主题、36 种字体搭配、随机推荐、置顶收藏、文本目录、快捷键与手势。',
  },
]

const palette = [
  { name: 'Sakura Rose', value: '#C13B5C', note: '默认主题：樱花粉' },
  { name: 'Sky Blue', value: '#0096FA', note: '晴空：Pixiv 蓝' },
  { name: 'Sea Glass', value: '#0F7B8A', note: '海盐：清透青蓝' },
  { name: 'Matcha', value: '#4D7A46', note: '抹茶：春绿' },
  { name: 'Lavender', value: '#6A55B0', note: '暮紫：暮色紫' },
  { name: 'Sunset', value: '#C25A2E', note: '落日：暖橘' },
  { name: 'Ink Paper', value: '#7A5A2E', note: '墨纸：赭石' },
  { name: 'Midnight', value: '#0D1017', note: '深夜：墨蓝' },
]

const changelog = [
  '重建为 Vue 3 + TypeScript + Vite 的单页应用，替换旧的静态页面与 jQuery 式脚本。',
  `建立图片管线：${stats.images} 张图像生成 480 / 960 / 1600 / 2400 像素的 WebP 版本、LQIP 与主色。`,
  '新增搜索面板、系列与作者页、热度榜、收藏夹、灯箱、下载密码弹窗与 404 页面。',
  '新增樱花粉主题，收敛字体与首页 / 排行 / 关于 / 收藏页布局，修复收藏按钮与响应式资源复用。',
  '通过 Pixiv 补充同作者作品，补充书签数据、来源链接与作者主页。',
  '第三轮：樱花粉设为默认主题并扩展至 8 套配色；标题与正文字体独立搭配（36 种组合 + 6 个预设）。',
  '新增 VIIM 看板娘引路、首页随机推荐、搜索分类与热门词、纯文本总目录、收藏置顶、六类排行榜。',
  '通过 Pixiv 日 / 周 / 月榜与高人气标签补充高质量作品，完善点赞、收藏、浏览、入榜记录与 95 位作者资料。',
  '第四轮：以 2026 年 12 个月榜为年度骨架，补充周 / 日 / 新人榜；从高人气标签殿堂池收入 24 幅经典，共 72 幅新作全部入库。',
  '21 位旧作者接入 Pixiv，原有作者资料全部刷新；46 幅缺来源旧作中 43 幅经图像相似度核验补上真实来源。',
  'PC 快捷键与帮助面板、灯箱缩放 / 平移、作品与榜单滑动、灯箱捏合与下滑关闭；移动端改为底部五点导航，搜索与外观面板重做。',
  '全站默认 noindex、robots 禁止抓取；移除 sitemap，降低被搜索引擎收录的概率。',
  '补齐 ESLint、Prettier、Vitest 覆盖率、GitHub Actions CI 与 Pages 自动部署。',
]
</script>

<template>
  <div class="about-page">
    <section class="about-hero">
      <div class="container-wide about-hero__grid">
        <div class="about-hero__copy">
          <p class="eyebrow"><Sparkles :size="13" aria-hidden="true" /> About Pising</p>
          <h1>
            一座不着急<br />
            <em>长大的美术馆。</em>
          </h1>
          <p class="lede">
            它最初只是 2024 年的一个静态网页：几张图、一个搜索框、一个笨拙的密码弹窗。
            后来它被重写过一次，又一次。现在，它终于有了一个愿意慢慢逛下去的界面。
          </p>
          <div class="about-hero__actions">
            <a
              :href="SITE.github"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--primary"
            >
              <Code2 :size="16" aria-hidden="true" />
              GitHub 仓库
            </a>
            <RouterLink to="/gallery" class="btn btn--ghost">
              去画廊看看
              <ArrowUpRight :size="15" aria-hidden="true" />
            </RouterLink>
          </div>
        </div>

        <div class="about-hero__mascot">
          <div class="about-hero__mascot-frame">
            <img
              :src="assetUrl('brand/partner-93.webp')"
              alt="Pising 看板娘 VIIM 的立绘"
              width="900"
              height="900"
            />
          </div>
          <span class="about-hero__mascot-label">VIIM · 看板娘</span>
          <span class="about-hero__mascot-note">Arcaea 的原创搭档，也是这座小馆的引路人。</span>
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container-wide about-stats">
        <div>
          <strong>{{ stats.artworks }}</strong>
          <span>幅插画</span>
        </div>
        <div>
          <strong>{{ stats.images }}</strong>
          <span>张图像</span>
        </div>
        <div>
          <strong>{{ stats.authors }}</strong>
          <span>位作者</span>
        </div>
        <div>
          <strong>{{ stats.series }}</strong>
          <span>个系列</span>
        </div>
        <div>
          <strong>{{ stats.popular }}</strong>
          <span>幅有热度记录</span>
        </div>
        <div>
          <strong>{{ stats.withPixiv }}</strong>
          <span>幅有 Pixiv 数据</span>
        </div>
      </div>
    </section>

    <section id="mascot" class="section section--tight about-mascot-section">
      <div class="container-wide about-mascot">
        <div class="about-mascot__copy">
          <p class="eyebrow">Mascot · VIIM</p>
          <h2>看板娘，是 Arcaea 的 VIIM。</h2>
          <p>
            VIIM 是 Arcaea 的原创搭档，由画师織平绘制，在 World Parallel
            中登场，关联曲目为《Paranoid Arc》。她是 World Parallel
            首批实装的原创搭档之一，立绘里带着一点龙的影子。
          </p>
          <p>
            在
            Pising，她不负责战斗，只负责引路：首页的随机推荐由她来抽，空状态和搜索无结果时她会出来说话，
            左下角的 VIIM 也会根据你所在的页面给一句提示。
          </p>
          <div class="about-mascot__actions">
            <a
              :href="SITE.arcaeaVimm"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--ghost btn--sm"
            >
              <BookOpen :size="14" aria-hidden="true" />
              在 Arcaea Wiki 查看 VIIM
              <ArrowUpRight :size="13" aria-hidden="true" />
            </a>
            <RouterLink to="/gallery" class="btn btn--soft btn--sm">
              让 VIIM 带你去画廊
              <ArrowRight :size="14" aria-hidden="true" />
            </RouterLink>
          </div>
        </div>
        <aside class="about-mascot__facts" aria-label="VIIM 小档案">
          <div>
            <span>身份</span>
            <strong>Arcaea 原创搭档</strong>
          </div>
          <div>
            <span>画师</span>
            <strong>織平</strong>
          </div>
          <div>
            <span>登场</span>
            <strong>World Parallel</strong>
          </div>
          <div>
            <span>关联曲目</span>
            <strong>Paranoid Arc</strong>
          </div>
          <div>
            <span>在 Pising</span>
            <strong>随机推荐 · 引路 · 提示</strong>
          </div>
        </aside>
      </div>
    </section>

    <section class="section">
      <div class="container-wide about-section">
        <div class="about-section__label">
          <p class="eyebrow">Story</p>
          <h2>它是怎么来的</h2>
        </div>
        <div class="timeline">
          <article class="timeline__item">
            <span class="timeline__year">2024</span>
            <div>
              <h3>从一张网页开始</h3>
              <p>
                最初的 Pising 是一个手写 HTML / CSS / JavaScript 的静态画廊，用 JSON 存作品信息，
                用滚动加载慢慢翻图。它很简陋，但已经包含了后来所有想法的雏形：浏览、搜索、收藏、下载。
              </p>
            </div>
          </article>
          <article class="timeline__item">
            <span class="timeline__year">2025</span>
            <div>
              <h3>第一次重写</h3>
              <p>
                vue-t 把页面拆成了 Vue 组件，尝试了路由、组合式函数与更清晰的目录。但它仍然依赖一个
                外部图片服务，部署与内容管理都很脆弱。
              </p>
            </div>
          </article>
          <article class="timeline__item">
            <span class="timeline__year">2026</span>
            <div>
              <h3>彻底重构</h3>
              <p>
                这一次，作品与页面一起搬进了仓库：原图、缩略图、元数据与构建脚本都可复现。 前端换成
                Vue 3 + TypeScript + Vite，补上测试、CI/CD 与完整的可访问性细节。
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="manifesto">
      <div class="container">
        <p class="manifesto__mark" aria-hidden="true">“</p>
        <blockquote>
          收藏是私人的，<br />
          浏览是开放的。
        </blockquote>
        <p class="manifesto__note">
          这里没有推荐算法，没有排行榜焦虑。只有一个人在某一段时间里，真心喜欢过的画。
        </p>
      </div>
    </section>

    <section class="section">
      <div class="container-wide about-section about-section--wide">
        <div class="about-section__label">
          <p class="eyebrow">Design</p>
          <h2>界面与气质</h2>
        </div>
        <div class="about-section__content">
          <div class="design-grid">
            <div class="design-card">
              <div class="design-card__heading">
                <Palette :size="17" aria-hidden="true" />
                <h3>颜色</h3>
              </div>
              <p>
                共 8
                套配色：樱花粉（默认）、晴空、海盐、抹茶、暮紫、落日、墨纸与深夜。每套都重新调过正文、
                次级文字与按钮的对比度，可以在页头的调色盘菜单里随时切换。
              </p>
              <div class="swatches">
                <div v-for="color in palette" :key="color.name" class="swatch">
                  <span class="swatch__chip" :style="{ background: color.value }"></span>
                  <span class="swatch__name">{{ color.name }}</span>
                  <span class="swatch__value">{{ color.value }}</span>
                  <span class="swatch__note">{{ color.note }}</span>
                </div>
              </div>
            </div>

            <div class="design-card design-card--type">
              <div class="design-card__heading">
                <Sparkles :size="17" aria-hidden="true" />
                <h3>字体</h3>
              </div>
              <p>
                默认使用 Microsoft YaHei / PingFang SC
                等系统无衬线；标题与正文可以分开选择黑体、宋体、楷体、 圆体、等宽与西文衬线，共 36
                种组合，也提供 6 个快速预设。全部走系统字体，不额外下载字体文件。
              </p>
              <p class="type-sample">Pising</p>
              <p class="type-sample type-sample--cn">把喜欢的画，收进一座小小的美术馆。</p>
              <p class="type-sample type-sample--body">
                正文：画廊、标签、说明与所有需要慢慢读的字。
              </p>
            </div>
          </div>

          <div class="tech-grid">
            <article v-for="item in tech" :key="item.title" class="tech-card">
              <span class="tech-card__icon"
                ><component :is="item.icon" :size="18" aria-hidden="true"
              /></span>
              <div>
                <h3>{{ item.title }}</h3>
                <p>{{ item.note }}</p>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container-wide about-section">
        <div class="about-section__label">
          <p class="eyebrow">Interaction</p>
          <h2>键盘与指尖</h2>
        </div>
        <div class="about-section__content">
          <div class="interaction-panel">
            <div class="interaction-panel__item">
              <span class="interaction-panel__icon" aria-hidden="true">
                <Keyboard :size="18" />
              </span>
              <div>
                <h3>PC 快捷键</h3>
                <p>
                  按 <kbd>?</kbd> 查看全部；<kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd> 搜索，<kbd
                    >G</kbd
                  >
                  序列跳转，<kbd>J</kbd> / <kbd>K</kbd> 换作品，<kbd>L</kbd> 打开大图，<kbd>F</kbd>
                  收藏，<kbd>T</kbd> 换主题。
                </p>
              </div>
            </div>
            <div class="interaction-panel__item">
              <span class="interaction-panel__icon" aria-hidden="true">
                <Smartphone :size="18" />
              </span>
              <div>
                <h3>移动端手势</h3>
                <p>
                  底部五个入口快速切换；作品页左右滑动换图或换作品；灯箱内左右滑动切换、下滑关闭，双击或双指捏合放大，放大后拖动查看局部。
                </p>
              </div>
            </div>
            <div class="interaction-panel__foot">
              <p>所有快捷键与手势都收在同一张面板里，随时可以按 <kbd>?</kbd> 再看一遍。</p>
              <button type="button" class="btn btn--primary btn--sm" @click="openShortcutHelp">
                <Keyboard :size="15" aria-hidden="true" />
                打开快捷键与手势
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container-wide about-section">
        <div class="about-section__label">
          <p class="eyebrow">Credits</p>
          <h2>作品与作者</h2>
        </div>
        <div class="credits">
          <p class="credits__intro">
            所有插画版权归原作者所有。Pising
            只做个人收藏与展示，不提供商业授权，也不声称拥有这些作品。
            如果某位作者希望撤下作品，请通过 GitHub 联系。
          </p>
          <div class="credits__authors">
            <RouterLink
              v-for="author in authors"
              :key="author.name"
              :to="{ name: 'author', params: { name: author.name } }"
              class="credit-author"
            >
              {{ author.name }}
              <span>{{ author.count }}</span>
            </RouterLink>
          </div>
          <div class="credits__series">
            <RouterLink
              v-for="item in series"
              :key="item.name"
              :to="{ name: 'series', params: { name: item.name } }"
              class="tag"
            >
              {{ item.name }} · {{ item.count }}
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container-wide about-section">
        <div class="about-section__label">
          <p class="eyebrow">Download</p>
          <h2>关于下载</h2>
        </div>
        <div class="about-note">
          <p>
            原图下载需要一个收藏密码。它写在构建配置里（<code>VITE_DOWNLOAD_PASSCODE</code>），
            仅用于减少误触与随意转载，并不是真正的加密：任何前端密码都可以被查看。请不要把它当作安全边界。
          </p>
          <p>
            下载后仅供个人收藏、学习与临摹使用。请保留作者信息，不要用于商业用途、二次发布或训练用途。
            多图作品会自动打包为 ZIP。
          </p>
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container-wide about-section">
        <div class="about-section__label">
          <p class="eyebrow">Changelog</p>
          <h2>v{{ SITE.version }}</h2>
        </div>
        <ul class="changelog">
          <li v-for="line in changelog" :key="line">
            <Heart :size="13" aria-hidden="true" />
            <span>{{ line }}</span>
          </li>
        </ul>
        <div class="site-info">
          <div>
            <span>版本</span>
            <strong>v{{ SITE.version }}</strong>
          </div>
          <div>
            <span>提交</span>
            <strong
              ><code>{{ COMMIT_SHA }}</code></strong
            >
          </div>
          <div>
            <span>构建于</span>
            <strong>{{ formatBuildTime(BUILD_TIME) }}</strong>
          </div>
          <div>
            <span>许可证</span>
            <strong>MIT（代码）</strong>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container-wide about-section">
        <div class="about-section__label">
          <p class="eyebrow">Links</p>
          <h2>友情链接</h2>
        </div>
        <div class="friend-links">
          <a
            v-for="link in SITE.friendLinks"
            :key="link.href"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer"
            class="friend-link"
          >
            <span>
              <strong>{{ link.label }}</strong>
              <small>{{ link.note }}</small>
            </span>
            <ArrowUpRight :size="16" aria-hidden="true" />
          </a>
        </div>
        <p class="about-tail">
          如果想看这个站点是怎么搭起来的，源码在
          <a :href="SITE.github" target="_blank" rel="noopener noreferrer">GitHub</a>。
          想聊聊某幅画，也可以在那里找到我。
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.about-hero {
  position: relative;
  padding-top: clamp(44px, 7vw, 90px);
  padding-bottom: clamp(40px, 6vw, 72px);
  overflow: hidden;
}

.about-hero::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  content: '';
  background:
    radial-gradient(42rem 30rem at 78% 12%, var(--rose-soft), transparent 65%),
    radial-gradient(40rem 28rem at 14% 2%, var(--brand-soft), transparent 62%);
}

.about-hero__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(240px, 0.6fr);
  gap: clamp(36px, 6vw, 90px);
  align-items: center;
}

.about-hero__copy h1 {
  margin-top: 16px;
  font-family: var(--font-display);
  font-size: clamp(3rem, 7vw, 6rem);
  font-weight: 600;
  line-height: 0.98;
  letter-spacing: -0.035em;
}

.about-hero__copy h1 em {
  color: var(--brand-ink);
}

.about-hero__copy .lede {
  margin-top: 22px;
}

.about-hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 28px;
}

.about-hero__mascot {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.about-hero__mascot-frame {
  position: relative;
  width: min(100%, 300px);
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 20%, var(--brand-soft), transparent 70%), var(--surface);
  border: 1px solid var(--line);
  border-radius: 50% 50% 46% 46% / 44% 44% 56% 56%;
  box-shadow: var(--shadow-lg);
  aspect-ratio: 1 / 1.05;
}

.about-hero__mascot-frame img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: bottom center;
}

.about-hero__mascot-label {
  padding: 4px 10px;
  margin-top: 14px;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--brand-ink);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
}

.about-hero__mascot-note {
  max-width: 26ch;
  margin-top: 8px;
  font-size: 0.66rem;
  text-align: center;
  color: var(--faint);
}

.about-stats {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.about-stats > div {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22px 10px;
  border-left: 1px solid var(--line);
}

.about-stats > div:first-child {
  border-left: 0;
}

.about-stats strong {
  font-family: var(--font-display);
  font-size: clamp(1.8rem, 3vw, 2.5rem);
  font-weight: 600;
  line-height: 1;
}

.about-stats span {
  margin-top: 4px;
  font-size: 0.68rem;
  color: var(--faint);
}

.about-mascot-section {
  scroll-margin-top: calc(var(--header-height) + 20px);
}

.about-mascot {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(280px, 0.8fr);
  gap: clamp(26px, 5vw, 64px);
  align-items: start;
  padding: clamp(22px, 4vw, 38px);
  background:
    radial-gradient(circle at 92% 6%, var(--brand-softer), transparent 46%), var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
}

.about-mascot__copy h2 {
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: clamp(1.8rem, 3vw, 2.4rem);
  font-weight: 600;
  line-height: 1.2;
}

.about-mascot__copy p:not(.eyebrow) {
  max-width: 58ch;
  margin-top: 14px;
  font-size: 0.86rem;
  line-height: 1.85;
  color: var(--muted);
}

.about-mascot__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;
}

.about-mascot__facts {
  overflow: hidden;
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
}

.about-mascot__facts > div {
  display: flex;
  gap: 14px;
  align-items: baseline;
  justify-content: space-between;
  padding: 11px 14px;
  border-bottom: 1px solid var(--line);
}

.about-mascot__facts > div:last-child {
  border-bottom: 0;
}

.about-mascot__facts span {
  flex: none;
  font-size: 0.64rem;
  letter-spacing: 0.08em;
  color: var(--faint);
  text-transform: uppercase;
}

.about-mascot__facts strong {
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--ink);
  text-align: right;
}

.about-section {
  display: grid;
  grid-template-columns: minmax(180px, 0.28fr) minmax(0, 1fr);
  gap: clamp(28px, 4vw, 56px);
  align-items: start;
}

.about-section--wide {
  grid-template-columns: 1fr;
  gap: 24px;
}

.about-section--wide .about-section__label {
  position: static;
  display: flex;
  gap: 18px;
  align-items: baseline;
}

.about-section--wide .about-section__label h2 {
  margin-top: 0;
}

.about-section__content {
  min-width: 0;
}

.interaction-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 22px;
  background:
    radial-gradient(circle at 100% 0%, var(--brand-soft), transparent 42%), var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.interaction-panel__item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.interaction-panel__icon {
  display: grid;
  flex: none;
  width: 36px;
  height: 36px;
  color: var(--brand-ink);
  background: var(--brand-soft);
  border-radius: 11px;
  place-items: center;
}

.interaction-panel__item h3 {
  font-family: var(--font-ui);
  font-size: 0.9rem;
  font-weight: 700;
}

.interaction-panel__item p {
  max-width: 64ch;
  margin-top: 4px;
  font-size: 0.8rem;
  line-height: 1.8;
  color: var(--muted);
}

.interaction-panel kbd {
  display: inline-block;
  padding: 1px 5px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  line-height: 1.5;
  color: var(--ink-2);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: 5px;
}

.interaction-panel__foot {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
}

.interaction-panel__foot p {
  flex: 1 1 220px;
  font-size: 0.72rem;
  color: var(--faint);
}

.about-section__label {
  position: sticky;
  top: calc(var(--header-height) + 28px);
}

.about-section__label h2 {
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3vw, 2.5rem);
  font-weight: 600;
  line-height: 1.2;
}

.timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.timeline__item {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr);
  gap: 20px;
  padding: 22px 0;
  border-top: 1px solid var(--line);
}

.timeline__item:first-child {
  padding-top: 0;
  border-top: 0;
}

.timeline__year {
  font-family: var(--font-display);
  font-size: 1.7rem;
  color: var(--brand-ink);
}

.timeline__item h3 {
  font-size: 1rem;
  font-weight: 650;
}

.timeline__item p {
  max-width: 62ch;
  margin-top: 8px;
  font-size: 0.86rem;
  line-height: 1.85;
  color: var(--muted);
}

.manifesto {
  padding: clamp(56px, 9vw, 110px) 0;
  margin-block: clamp(20px, 4vw, 48px);
  text-align: center;
  background:
    radial-gradient(circle at 50% 100%, var(--brand-soft), transparent 55%), var(--surface);
  border-block: 1px solid var(--line);
}

.manifesto__mark {
  font-family: var(--font-display);
  font-size: 4rem;
  line-height: 0.6;
  color: var(--rose);
  opacity: 0.5;
}

.manifesto blockquote {
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: clamp(2rem, 4.6vw, 3.6rem);
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.manifesto__note {
  max-width: 46ch;
  margin: 18px auto 0;
  font-size: 0.84rem;
  line-height: 1.8;
  color: var(--muted);
}

.design-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: 18px;
}

.design-card {
  padding: 22px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
}

.design-card__heading {
  display: flex;
  gap: 8px;
  align-items: center;
  color: var(--brand-ink);
}

.design-card__heading h3 {
  font-family: var(--font-ui);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.design-card > p {
  margin-top: 10px;
  font-size: 0.82rem;
  line-height: 1.8;
  color: var(--muted);
}

.swatches {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 18px;
}

.swatch {
  display: grid;
  grid-template-columns: 34px 1fr;
  grid-template-rows: auto auto auto;
  column-gap: 10px;
}

.swatch__chip {
  grid-row: span 3;
  margin-top: 2px;
  border: 1px solid var(--line);
  border-radius: var(--radius-xs);
}

.swatch__name {
  font-size: 0.72rem;
  font-weight: 600;
}

.swatch__value {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  color: var(--faint);
}

.swatch__note {
  font-size: 0.62rem;
  color: var(--faint);
}

.type-sample {
  margin-top: 18px;
  font-family: var(--font-display);
  font-size: 2.4rem;
  line-height: 1.1;
}

.type-sample--cn {
  font-size: 1.25rem;
}

.type-sample--body {
  font-family: var(--font-ui);
  font-size: 0.82rem;
  line-height: 1.7;
  color: var(--muted);
}

.tech-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 18px;
}

.tech-card {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
}

.tech-card__icon {
  display: grid;
  flex: none;
  width: 34px;
  height: 34px;
  color: var(--brand-ink);
  background: var(--brand-softer);
  border-radius: var(--radius-sm);
  place-items: center;
}

.tech-card h3 {
  font-size: 0.82rem;
  font-weight: 650;
}

.tech-card p {
  margin-top: 4px;
  font-size: 0.72rem;
  line-height: 1.6;
  color: var(--muted);
}

.credits__intro {
  max-width: 64ch;
  font-size: 0.86rem;
  line-height: 1.85;
  color: var(--muted);
}

.credits__authors {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 20px;
}

.credit-author {
  display: inline-flex;
  gap: 5px;
  align-items: baseline;
  padding: 5px 10px;
  font-size: 0.76rem;
  color: var(--ink-2);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  transition:
    color 0.2s var(--ease),
    border-color 0.2s var(--ease);
}

.credit-author:hover {
  color: var(--brand-ink);
  border-color: var(--brand);
}

.credit-author span {
  font-size: 0.62rem;
  color: var(--faint);
}

.credits__series {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding-top: 18px;
  margin-top: 18px;
  border-top: 1px solid var(--line);
}

.about-note {
  display: grid;
  gap: 12px;
  max-width: 70ch;
}

.about-note p {
  font-size: 0.85rem;
  line-height: 1.85;
  color: var(--muted);
}

.about-note code {
  padding: 1px 5px;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--ink-2);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: 3px;
}

.changelog {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.changelog li {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 0.84rem;
  line-height: 1.7;
  color: var(--muted);
}

.changelog li svg {
  flex: none;
  margin-top: 5px;
  color: var(--rose);
}

.site-info {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding-top: 20px;
  margin-top: 24px;
  border-top: 1px solid var(--line);
}

.site-info > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.site-info span {
  font-size: 0.62rem;
  color: var(--faint);
}

.site-info strong {
  font-size: 0.76rem;
  font-weight: 500;
  color: var(--ink-2);
}

.site-info code {
  font-family: var(--font-mono);
  font-size: 0.72rem;
}

.friend-links {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.friend-link {
  display: flex;
  gap: 14px;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  transition:
    border-color 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.friend-link:hover {
  border-color: var(--line-strong);
  transform: translateY(-1px);
}

.friend-link > span {
  display: flex;
  flex-direction: column;
}

.friend-link strong {
  font-size: 0.82rem;
}

.friend-link small {
  font-size: 0.66rem;
  color: var(--faint);
}

.friend-link > svg {
  color: var(--faint);
}

.about-tail {
  max-width: 62ch;
  margin-top: 24px;
  font-size: 0.8rem;
  line-height: 1.8;
  color: var(--muted);
}

.about-tail a {
  color: var(--brand-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-width: 1000px) {
  .about-hero__grid {
    grid-template-columns: 1fr;
  }

  .about-hero__mascot {
    display: none;
  }

  .about-section,
  .about-section--wide {
    grid-template-columns: 1fr;
  }

  .about-mascot {
    grid-template-columns: 1fr;
  }

  .about-section__label,
  .about-section--wide .about-section__label {
    position: static;
    display: block;
  }

  .about-section--wide .about-section__label h2 {
    margin-top: 8px;
  }

  .tech-grid {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 720px) {
  .about-stats {
    grid-template-columns: repeat(3, 1fr);
  }

  .about-stats > div:nth-child(4) {
    border-left: 0;
  }

  .design-grid,
  .tech-grid,
  .friend-links {
    grid-template-columns: 1fr;
  }

  .about-mascot {
    padding: 20px;
  }

  .site-info {
    grid-template-columns: 1fr 1fr;
  }

  .timeline__item {
    grid-template-columns: 64px minmax(0, 1fr);
    gap: 12px;
  }

  .timeline__year {
    font-size: 1.3rem;
  }
}

@media (orientation: landscape) and (max-height: 620px) {
  .about-hero {
    padding-top: 24px;
    padding-bottom: 28px;
  }

  .about-hero__mascot {
    display: none;
  }

  .about-hero__copy h1 {
    font-size: clamp(2.4rem, 5vw, 4rem);
  }

  .manifesto {
    padding-block: 48px;
  }
}
</style>
