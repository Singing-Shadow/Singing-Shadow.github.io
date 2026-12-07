<div align="center">

# Pising

**把喜欢的画，收进一座小小的美术馆。**

一座私人的插画收藏馆，收录 **60 幅**来自 Pixiv 的插画、**64 张**图像、**35 位**作者与 **10 个**系列。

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
- 浏览体验参考 Pixiv：系列 / 作者 / 标签、热度、收藏与作品详情；
- 但没有推荐算法、没有账号系统、没有信息流，只有一份私人的偏爱。

> 所有插画版权归原作者所有。本站仅作个人收藏与展示，不提供商业授权。

## 功能

| 模块       | 能力                                                                            |
| ---------- | ------------------------------------------------------------------------------- |
| 画廊       | 响应式瀑布流、系列 / 作者 / 标签筛选、搜索高亮、排序、网格 / 列表视图、分页加载 |
| 作品详情   | 多图切换、缩略图、分辨率与体积、标签、作者入口、相关作品、上一幅 / 下一幅       |
| 搜索       | `Ctrl / Cmd + K` 全局面板，作品 / 作者 / 系列 / 标签分组，方向键 + Enter 操作   |
| 作者与系列 | 独立的作者页与系列页，按热度或时间浏览                                          |
| 热度榜     | 从 Pixiv 收藏标签推算的热度排名，明确标注“仅供浏览参考”                         |
| 收藏       | 本地收藏、跨标签同步、收藏筛选、导出 JSON、清空可撤销                           |
| 观看       | 全屏灯箱、键盘切换、原图直链、下载密码弹窗（多图自动 ZIP）                      |
| 主题       | 浅色 / 深色 / 跟随系统，首屏无闪烁，同步 `theme-color`                          |
| 无障碍     | 跳转链接、语义化标题、焦点管理、弹层焦点锁、键盘操作、减少动效、44px 触控区域   |
| 性能       | 多尺寸 WebP + `srcset` + LQIP + 主色占位、路由级拆分、图片懒加载                |
| 工程       | ESLint、Prettier、vue-tsc、Vitest 覆盖率、CI/CD、CodeQL、Dependabot             |

### 页面预览

| 画廊                              | 作品详情                           |
| --------------------------------- | ---------------------------------- |
| ![画廊](docs/preview-gallery.png) | ![作品详情](docs/preview-work.png) |

| 移动端首页                                  | 移动端画廊                                     |
| ------------------------------------------- | ---------------------------------------------- |
| ![移动端首页](docs/preview-mobile-home.png) | ![移动端画廊](docs/preview-mobile-gallery.png) |

![深色模式首页](docs/preview-dark.png)

## 技术栈

| 层       | 选择                                                                   |
| -------- | ---------------------------------------------------------------------- |
| 前端     | Vue 3.5（组合式 API + `<script setup>`）、Vue Router 4、TypeScript 5.9 |
| 构建     | Vite 7、路由级代码拆分、静态产物                                       |
| 样式     | 原生 CSS、CSS 变量设计系统、容器与断点、深浅色主题                     |
| 图标     | `@lucide/vue`                                                          |
| 字体     | 本地 Instrument Serif + 系统中文字体栈                                 |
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

| 命令                    | 作用                                             |
| ----------------------- | ------------------------------------------------ |
| `npm run dev`           | 启动 Vite 开发服务器                             |
| `npm run build`         | 类型无关的生产构建 + 404 / sitemap / robots 生成 |
| `npm run preview`       | 预览 `dist/`                                     |
| `npm run lint`          | ESLint（零警告）                                 |
| `npm run format:check`  | Prettier 检查                                    |
| `npm run typecheck`     | `vue-tsc` + `tsc`                                |
| `npm test`              | Vitest 单次运行                                  |
| `npm run test:coverage` | 覆盖率报告（`coverage/`）                        |
| `npm run verify`        | lint + format + typecheck + coverage + build     |
| `npm run media`         | 重新生成图片派生资源与目录 JSON                  |
| `npm run media:force`   | 强制重建全部派生图                               |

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
│  ├─ postbuild.mjs         # 404、sitemap、robots、资源完整性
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

1. 校验 60 幅作品与图片数量；
2. 为每张图生成 480 / 960 / 1600 / 2400（按原图宽度裁剪）的 WebP；
3. 生成 24px LQIP（内联 data URI）与主色；
4. 写入 `src/data/artworks.json`、`authors.json`、`series.json`、`stats.json`；
5. 为 59、60 号多图作品生成 ZIP；
6. 重建品牌图标与 OG 封面可运行 `python scripts/build-brand.py`。

首次把旧仓库的图片导入：

```bash
python scripts/build-media.py --source path/to/legacy-picture
```

完整字段、命名规则与新增作品流程见 [docs/content.md](docs/content.md)。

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

当前覆盖：148 个测试，语句 / 行覆盖率约 96%，分支约 86%，函数约 85%。覆盖率门槛写在 `vitest.config.ts`，CI 会强制检查。

测试覆盖：

- 目录完整性（60 幅 / 64 张 / 文件存在 / 尺寸与来源）；
- 搜索、筛选、排序、URL 参数往返；
- 收藏、主题、搜索面板、Toast、滚动锁、焦点陷阱、页面 Meta；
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
- 主题内联脚本在样式前执行，避免首屏闪白。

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
- Arcaea Wiki：<https://arcwiki.mcd.blue>
