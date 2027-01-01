<div align="center">

# Pising

**把喜欢的画，收进一座小小的美术馆。**

一座私人的插画收藏馆，收录 **238 幅**来自 Pixiv 的插画、**275 张**图像、**161 位**作者与 **29 个**系列。

[![CI](https://github.com/Singing-Shadow/Singing-Shadow.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/Singing-Shadow/Singing-Shadow.github.io/actions/workflows/ci.yml)
[![Deploy](https://github.com/Singing-Shadow/Singing-Shadow.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/Singing-Shadow/Singing-Shadow.github.io/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-0096fa.svg)](LICENSE)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg)](https://www.typescriptlang.org/)

[在线浏览](https://singing-shadow.github.io) · [问题反馈](https://github.com/Singing-Shadow/Singing-Shadow.github.io/issues) · [更新日志](CHANGELOG.md)

</div>

![Pising 首页](docs/preview-home.png)

## 这是什么

Pising 最初是 2024 年的一个手写静态网页，后来用 Vue 重写过一次。2026 年，它被彻底重构为一个**可维护的静态插画档案**：

- 作品、原图、缩略图、元数据与构建脚本全部在同一个仓库；
- 前端是 Vue 3 + TypeScript + Vite，部署在 GitHub Pages；
- 浏览体验参考 Pixiv：系列 / 作者 / 标签、书签 / 点赞 / 浏览数据、多榜单、收藏与作品详情；
- 通过 Pixiv 2026 年 12 个月榜（年度代理）、周 / 日 / 新人榜与高人气标签殿堂池补充高质量作品，记录实际书签、点赞、浏览、来源、入榜记录与作者资料；
- PC 端有完整快捷键与快捷键帮助面板；移动端有底部五点导航、作品 / 榜单滑动、灯箱捏合缩放、双击缩放与下滑关闭；
- 樱花粉为默认主题，8 套配色与 36 种字体搭配可自由组合；
- VIIM 是 Arcaea 的原创搭档，也是站内随机推荐与引路功能的看板娘；
- 私人分享：全站 `noindex`、robots 禁止抓取、不生成 sitemap；
- 但没有推荐算法、没有账号系统、没有信息流，只有一份私人的偏爱。

> 所有插画版权归原作者所有。本站仅作个人收藏与展示，不提供商业授权。

## 功能

| 模块       | 能力                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------- |
| 画廊       | 瀑布流 / 列表 / 纯文本三视图、系列 / 作者 / 标签筛选、搜索高亮、排序、分页加载                  |
| 文本目录   | `/catalog` 全量纯文本总表，不加载图片，支持搜索、排序、高亮，适合慢网                           |
| 作品详情   | 多图切换、分辨率与体积、Pixiv 书签 / 点赞 / 浏览 / 入榜记录、来源链接、作者入口、相关作品       |
| 搜索       | `Ctrl / Cmd + K` 全局面板；作品 / 作者 / 系列 / 标签 scope；最近搜索、热门标签、热门作者、系列  |
| 互动       | `?` 快捷键 / 手势帮助；`g` 序列跳转；`t` 主题；作品页 `j/k/f/l/d`；灯箱缩放、平移与手势         |
| 作者与系列 | 作者页含简介（可展开）、Pixiv / Twitter / 个人主页与 Pixiv 插画数；21 位旧作者完成映射          |
| 排行榜     | Pixiv 收藏 / 点赞 / 浏览、综合热度、作者榜、系列榜六类；冠军展台 + runner + 行式榜单            |
| 随机推荐   | 首页 VIIM 随机推荐卡：加权抽取、短历史去重、每日稳定一抽；左下角引路面板                        |
| 收藏       | 本地收藏、跨标签同步、收藏筛选、图钉置顶、导出 JSON、清空可撤销                                 |
| 外观       | 樱花粉（默认）/ 晴空 / 海盐 / 抹茶 / 暮紫 / 落日 / 墨纸 / 深夜 + 跟随系统；标题/正文 6×6 字体   |
| 观看       | 全屏灯箱、键盘 / 手势切换、`+ − 0` / 滚轮 / 双击 / 捏合缩放、原图直链、下载密码弹窗（多图 ZIP） |
| 移动端     | 底部五点导航、全屏搜索、全宽主题 / 字体面板、筛选两列 + 分段视图、滑动切换与安全区适配          |
| 无障碍     | 跳转链接、语义化标题、焦点管理、弹层焦点锁、键盘操作、减少动效、44px 触控区域                   |
| 性能       | 多尺寸 WebP + `srcset` + LQIP + 主色占位、路由级拆分、图片懒加载、缩放复用已加载图片            |
| 隐私       | 全站 `noindex, nofollow, noarchive, nosnippet, noimageindex`；robots `Disallow: /`；无 sitemap  |
| 工程       | ESLint、Prettier、vue-tsc、Vitest 覆盖率、CI/CD、CodeQL、Dependabot                             |

### 页面预览

| 默认首页（樱花粉）                 | 主题菜单                                 | 字体搭配                                |
| ---------------------------------- | ---------------------------------------- | --------------------------------------- |
| ![默认首页](docs/preview-home.png) | ![主题菜单](docs/preview-theme-menu.png) | ![字体搭配](docs/preview-font-menu.png) |

| 本期精选                                      | 排行榜前三                                         | 作者榜                                           |
| --------------------------------------------- | -------------------------------------------------- | ------------------------------------------------ |
| ![本期精选](docs/preview-home-spotlight.png)  | ![排行榜前三](docs/preview-ranking-top3.png)       | ![作者榜](docs/preview-ranking-authors.png)      |
| 文本总目录                                    | 全局搜索                                           | VIIM 引路                                        |
| ![文本总目录](docs/preview-catalog.png)       | ![全局搜索](docs/preview-search.png)               | ![VIIM 引路](docs/preview-mascot.png)            |
| 作品详情                                      | 作者资料                                           | 我的收藏与置顶                                   |
| ![作品详情](docs/preview-work.png)            | ![作者资料](docs/preview-author.png)               | ![我的收藏与置顶](docs/preview-favorites.png)    |
| 快捷键与手势                                  | 画廊                                               | 界面与气质                                       |
| ![快捷键与手势](docs/preview-shortcuts.png)   | ![画廊](docs/preview-gallery.png)                  | ![界面与气质](docs/preview-about-design.png)     |
| 移动端首页                                    | 移动端画廊                                         | 移动端作品页                                     |
| ![移动端首页](docs/preview-mobile-home.png)   | ![移动端画廊](docs/preview-mobile-gallery.png)     | ![移动端作品](docs/preview-mobile-work.png)      |
| 移动端搜索                                    | 移动端文本目录                                     | 深色模式                                         |
| ![移动端搜索](docs/preview-mobile-search.png) | ![移动端文本目录](docs/preview-mobile-catalog.png) | ![深色模式](docs/preview-dark.png)               |
| 灯箱（缩放）                                  | 键盘与指尖                                         | 移动端排行榜                                     |
| ![灯箱](docs/preview-lightbox.png)            | ![键盘与指尖](docs/preview-about-interaction.png)  | ![移动端排行榜](docs/preview-mobile-ranking.png) |

## 技术栈

| 层       | 选择                                                                   |
| -------- | ---------------------------------------------------------------------- |
| 前端     | Vue 3.5（组合式 API + `<script setup>`）、Vue Router 4、TypeScript 5.9 |
| 构建     | Vite 7、路由级代码拆分、静态产物                                       |
| 样式     | 原生 CSS、CSS 变量设计系统、容器与断点、8 套主题                       |
| 图标     | `@lucide/vue`                                                          |
| 字体     | 6 种系统字体栈，标题/正文独立组合，36 种搭配；不加载 Web 字体          |
| 测试     | Vitest 3、`@vue/test-utils`、jsdom、V8 覆盖率                          |
| 资源管线 | Python + Pillow：WebP 多尺寸、LQIP、主色、OG 封面、品牌图标            |
| 交付     | GitHub Actions → GitHub Pages；CodeQL；Dependency Review；Dependabot   |

没有后端、数据库或运行时 API。作品目录在构建期生成，搜索与收藏完全在浏览器里完成。

## 快速开始

要求 **Node.js >= 22.12**（CI 使用 24 LTS）与 npm >= 10。仓库已包含全部静态资源，不需要额外下载图片。

```bash
git clone https://github.com/Singing-Shadow/Singing-Shadow.github.io.git
cd Singing-Shadow.github.io
npm ci
npm run dev
```

打开 <http://localhost:5173>。

生产构建与本地预览：

```bash
npm run build
npm run preview
# http://localhost:4173
```

## 常用命令

| 命令                    | 作用                                                           |
| ----------------------- | -------------------------------------------------------------- |
| `npm run dev`           | 启动 Vite 开发服务器                                           |
| `npm run build`         | 类型无关的生产构建 + 404 / robots / 资源校验（不生成 sitemap） |
| `npm run preview`       | 预览 `dist/`                                                   |
| `npm run lint`          | ESLint（零警告）                                               |
| `npm run format:check`  | Prettier 检查                                                  |
| `npm run typecheck`     | `vue-tsc` + `tsc`                                              |
| `npm test`              | Vitest 单次运行                                                |
| `npm run test:coverage` | 覆盖率报告（`coverage/`）                                      |
| `npm run verify`        | lint + format + typecheck + coverage + build                   |
| `npm run media`         | 重新生成图片派生资源与目录 JSON                                |
| `npm run media:force`   | 强制重建全部派生图                                             |

## 目录结构

```text
.
├─ .github/                 # CI/CD、Issue/PR 模板、Dependabot
├─ docs/                    # 架构、设计、内容、部署、测试文档与预览图
├─ public/
│  ├─ media/<id>/           # 原图、响应式 WebP、多图 ZIP
│  ├─ brand/                # 看板娘、Logo、图标
│  ├─ og/                   # 社交分享封面
│  ├─ favicon.* / icon-*.png
│  └─ site.webmanifest
├─ scripts/
│  ├─ build-media.py        # 图片管线 + 目录 JSON
│  ├─ build-brand.py        # 图标、OG、品牌图
│  ├─ collect-round4.py     # 2 小时 Pixiv 收集：榜单 / 筛选 / WebP / 分批
│  ├─ import-round4.py      # 批次幂等导入 + 作者资料合并
│  ├─ merge-legacy-pixiv.py # 旧作品图像核验后的来源回填
│  ├─ enrich-pixiv.py       # 刷新书签 / 点赞 / 浏览与 syncedAt
│  ├─ postbuild.mjs         # 404、robots（noindex）、资源完整性
│  └─ source/               # 作者元数据与品牌源文件
├─ src/
│  ├─ assets/styles/        # tokens.css / base.css / index.css
│  ├─ components/           # 卡片、筛选、搜索、灯箱、弹窗等
│  ├─ composables/          # 主题、收藏、搜索、焦点、Toast 等
│  ├─ data/                 # 生成的目录 JSON 与站点配置
│  ├─ directives/           # v-reveal
│  ├─ lib/                  # 搜索、筛选、格式化、分享、随机
│  ├─ router/
│  ├─ test/                 # 测试设置与路由工具
│  ├─ views/                # 首页、画廊、详情、作者、系列、收藏、关于、404
│  ├─ App.vue
│  └─ main.ts
├─ index.html
├─ vite.config.ts
├─ vitest.config.ts
├─ eslint.config.js
└─ package.json
```

## 内容管线

作品元数据在 `scripts/source/artworks.meta.json`，原图在 `public/media/<id>/`。修改后运行：

```bash
python scripts/build-media.py
```

脚本会：

1. 校验作品与图片数量（当前 238 幅 / 275 张）；
2. 为每张图生成 480 / 960 / 1600 / 2400（按原图宽度裁剪）的 WebP；
3. 生成 24px LQIP（内联 data URI）与主色；
4. 写入 `src/data/artworks.json`、`authors.json`、`series.json`、`stats.json`；
5. 为多图作品生成 ZIP；
6. 重建品牌图标与 OG 封面可运行 `python scripts/build-brand.py`。

首次把旧仓库的图片导入：

```bash
python scripts/build-media.py --source path/to/legacy-picture
```

完整字段、命名规则与新增作品流程见 [docs/content.md](docs/content.md)。

### 第四轮 Pixiv 收集

```bash
# 1) 2 小时收集：12 个月榜 + 周 / 日 / 新人榜 + 高人气标签；3 批、72 幅
python scripts/collect-round4.py --hours 2

# 2) 批次就绪后导入；可反复运行（幂等）
python scripts/import-round4.py

# 3) 旧作品来源图片核验后回填（43 幅）
python scripts/merge-legacy-pixiv.py

# 4) 刷新全部 Pixiv 数据与 syncedAt，再重建派生图 / JSON
python scripts/enrich-pixiv.py
python scripts/build-media.py
```

`collect-round4.py` 会自动切换到带 Pillow 的 DSH Python 运行时，不修改系统 Python；`build-media.py` 需要带 Pillow 的 Python（本机系统 `python` 缺少 Pillow 时可使用 DSH 自带运行时）。收集 / 核验的候选池、证据与限制见 [docs/pixiv-collection.md](docs/pixiv-collection.md)。

## 键盘与手势

按 **`?`** 可以随时打开完整的快捷键与手势面板（页脚和关于页也有入口）。

| 范围   | 操作                                                                               |
| ------ | ---------------------------------------------------------------------------------- |
| 全局   | `Ctrl / Cmd + K` 搜索；`?` 帮助；`g` 后接 `h/g/r/c/f/a` 跳转；`t` / `Shift+T` 主题 |
| 作品页 | `j` / `k` 相邻作品；`[` / `]` 或方向键切换图片；`f` 收藏；`l` 灯箱；`d` 下载       |
| 灯箱   | 方向键切换；`+` / `=`、`-`、`0` 缩放与重置；滚轮缩放；放大后拖动                   |
| 移动端 | 底部导航；作品 / 排行左右滑动；灯箱左右滑动、下滑关闭、双击 / 捏合放大、拖动       |

输入框、下拉、可编辑区域与弹层打开时，除搜索外不会触发快捷键。实现与交互细节见 [docs/design.md](docs/design.md)。

## 部署到 GitHub Pages

1. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 推送到 `main` 后，[deploy.yml](.github/workflows/deploy.yml) 会构建并发布 `dist/`。
3. 可选：在 **Settings → Secrets and variables → Actions → Variables** 添加 `DOWNLOAD_PASSCODE`（默认 `616`）。
4. 自定义域名时，把 `SITE_URL` 与 `VITE_SITE_URL` 改成你的域名，并在 `public/` 放置 `CNAME`。

站点是 SPA，构建会把 `index.html` 复制为 `404.html`，因此直接访问 `/works/16`、`/series/Arcaea` 不会 404。

详见 [docs/deployment.md](docs/deployment.md)。

## 测试与质量

```bash
npm run verify
```

当前覆盖：52 个测试文件、294 个测试；语句 / 行覆盖率 97.52%，分支 87.23%，函数 89.78%。覆盖率门槛写在 `vitest.config.ts`，CI 会强制检查。

测试覆盖：

- 目录完整性（238 幅 / 275 张 / 文件存在 / 尺寸与来源）；
- 搜索、筛选、排序、URL 参数往返；
- 收藏、主题（含樱花粉）、搜索面板、Toast、滚动锁、焦点陷阱、页面 Meta；
- 卡片、图片、筛选栏、搜索面板、灯箱、下载弹窗、页头页脚；
- 所有页面的渲染与关键交互。

详见 [docs/testing.md](docs/testing.md)。

## 无障碍与性能

- 跳转链接、`main` 焦点、语义化 landmark 与标题层级；
- 弹层使用 `role="dialog"` + `aria-modal`，Esc 关闭，焦点锁与恢复；
- 所有图标按钮有可访问名称，图片有 alt，装饰图 `alt=""` / `aria-hidden`；
- 支持 `prefers-reduced-motion`；
- 图片使用 `width` / `height` + 宽高比避免 CLS，首屏图 `fetchpriority="high"`；
- 生产构建按路由拆分，图标与 Vue 运行时单独分包；
- 主题内联脚本在样式前执行，避免首屏闪白；
- 横屏 / 竖屏 / 超宽屏使用不同布局；窗口比例切换时复用已加载图片、不重建组件，缩小时不新增图片请求。

## Pixiv 数据维护

- 作者映射在 `scripts/source/pixiv-authors.json`，详细档案（简介 / 主页 / Twitter / 总作品数）在 `scripts/source/author-profiles.json`；
- 新作品的来源信息写在 `scripts/source/artworks.meta.json` 的 `pixiv` 字段（含书签 / 点赞 / 浏览 / 入榜记录）；
- `python scripts/enrich-pixiv.py` 可刷新现有 Pixiv 作品的实际数据（需要 Clash 本地代理）；
- 新导入的原图会经 `python scripts/compress-new-originals.py` 转为高质量 WebP（最长边 3200px），避免仓库被超大 PNG 撑大；
- 作品详情与作者页会展示 Pixiv 来源链接、书签 / 点赞 / 浏览、入榜记录与作者简介；
- 第四轮 72 件候选的端点、筛选规则、质量门槛、殿堂经典比例与限制见 [docs/pixiv-collection.md](docs/pixiv-collection.md)；
- 43 幅旧作通过图像相似度（0.9996–1.0）回填来源；3 幅因失效 / 无法匹配保持原样；证据在 `scripts/source/pixiv-legacy-matches.json`；
- 所有作者都补齐了 Pixiv 映射与 `refreshedAt`；作者页展示简介、外部链接、Pixiv 插画数与资料更新时间。

## 致谢与版权

- 插画：各位原作者（页面内均有署名与作者页），来源为 Pixiv；
- 看板娘与部分 Arcaea 素材：Arcaea / Arcaea Wiki；
- 灵感：Pixiv 的浏览与作品详情结构；
- 代码：MIT。

如果你希望撤下某幅作品，请通过 [SECURITY.md](SECURITY.md) 中的私密渠道联系。

## 链接

- 在线站点：<https://singing-shadow.github.io>
- 旧版本：仓库的 Git 历史（本次重构前的 `main`）
- 早期 Vue 尝试：<https://github.com/Singing-Shadow/vue-t>
- Pixiv：<https://www.pixiv.net>
- Arcaea Wiki：<https://wiki.arcaea.cn/>
- 题库答题系统：<http://159.75.85.244/>
