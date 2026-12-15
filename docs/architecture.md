# 架构设计

## 1. 目标与约束

Pising 是一个**纯静态、可长期维护的个人插画档案**。目标不是做内容平台，而是：

- 让作品的浏览、检索、收藏与分享足够顺手；
- 让新增 / 替换作品只需要改 JSON 与图片，不碰业务代码；
- 让构建、测试、部署可以完全交给 CI；
- 保持零后端、零运行时 API、零账号系统。

约束：

- 部署在 GitHub Pages，只有静态文件，没有服务端重写；
- 仓库同时承载约 427 MB 图片，克隆与 Actions 构建都要考虑体积；
- 作品版权归原作者，页面必须保留署名与撤下渠道；
- 没有设计 / 前端团队，组件需要自解释、少依赖。

## 2. 技术选择

| 关注点 | 选择                                  | 原因                                                                 |
| ------ | ------------------------------------- | -------------------------------------------------------------------- |
| UI     | Vue 3 + `<script setup>` + TypeScript | 交互密集的筛选 / 灯箱 / 收藏适合组件化；类型能兜住 JSON 目录         |
| 路由   | Vue Router 4（history 模式）          | 作品、作者、系列都有稳定 URL；GitHub Pages 用 404 fallback           |
| 构建   | Vite 7                                | 快速、静态产物简单、路由级拆分                                       |
| 状态   | 模块级 composable + `ref`             | 规模小，不引入 Pinia；主题 / 字体 / 收藏 / 搜索是全局单例            |
| 样式   | 原生 CSS + tokens                     | 没有 UI 框架负担；主题通过 `data-theme`、字体通过 `data-font-*` 切换 |
| 图标   | `@lucide/vue`                         | 统一线条、按需 tree-shake                                            |
| 测试   | Vitest + jsdom + VTU                  | 与 Vite 同构，速度快                                                 |
| 图片   | Python + Pillow 离线生成              | 构建期不需要原生图像依赖；可复现                                     |

## 3. 运行时结构

```mermaid
flowchart LR
  JSON[src/data/*.json] --> Catalog[catalog.ts]
  Catalog --> Views
  Views --> Components
  Composables[theme / font / favorites / search / toast] --> Views
  Public[public/media] --> ArtworkImage
  Router --> Views
  Views --> Meta[usePageMeta]
```

- `src/data/*.json` 是构建期产物，由 `scripts/build-media.py` 生成并提交。
- `catalog.ts` 负责索引、排序与派生集合，不在组件里重复计算。
- 视图只负责编排；卡片、筛选、灯箱、弹窗是可复用组件。
- 全局状态都是模块级 composable：导入即单例，跨组件共享，不依赖 provide/inject。

## 4. 路由

| 路径               | 名称        | 页面                                                        |
| ------------------ | ----------- | ----------------------------------------------------------- |
| `/`                | `home`      | 首页：Hero、精选、热门 + 随机推荐、系列、最近收录           |
| `/gallery`         | `gallery`   | 画廊：筛选、搜索、排序、分页、网格 / 列表 / 文本视图        |
| `/catalog`         | `catalog`   | 纯文本总目录：不加载图片，全量检索与排序                    |
| `/ranking`         | `ranking`   | 六类排行榜（Pixiv 收藏 / 点赞 / 浏览 / 综合 / 作者 / 系列） |
| `/favorites`       | `favorites` | 本地收藏；支持图钉置顶                                      |
| `/works/:id(\d+)`  | `work`      | 作品详情                                                    |
| `/authors/:name`   | `author`    | 作者页                                                      |
| `/series/:name`    | `series`    | 系列页                                                      |
| `/about`           | `about`     | 关于、设计、致谢、更新日志                                  |
| `/:pathMatch(.*)*` | `not-found` | 404                                                         |

- 所有页面懒加载，Vite 自动拆分 CSS / JS。
- `scrollBehavior` 优先恢复浏览器位置，其次是顶部；hash 会滚动到目标。
- 作者与系列参数使用 `encodeURIComponent`，中文、括号、emoji 都能工作。

## 5. 数据模型

```ts
interface Artwork {
  id: number
  title: string
  author: string
  series: string
  tags: string[]
  popularity: number
  imageCount: number
  downloadZip: string | null
  cover: ArtworkImage
  images: ArtworkImage[]
  pixiv?: {
    illustId: string
    url: string
    authorId: string
    authorUrl: string
    bookmarks: number
    likes?: number
    views: number
    createDate: string | null
    pageCount: number
    rankingSource?: string | null
  }
}

interface AuthorSummary {
  name: string
  count: number
  popularity: number
  bookmarks: number
  likes: number
  views: number
  latestId: number
  topSeries: string
  pixivUserId?: string
  pixivUrl?: string
  bio?: string
  webpage?: string
  twitterUrl?: string
  totalIllusts?: number
}
```

- `cover` 与 `images[0]` 内容相同，方便卡片直接取用。
- `src` 是最大尺寸的派生图；`sources` 用于 `srcset`。
- `color` / `lqip` 用于加载占位，`width` / `height` 避免 CLS。
- `popularity` 从标签中的收藏里程碑推算；有 `pixiv.bookmarks` 时以实际书签为准。
- `authors.json` / `series.json` 同时汇总书签、点赞、浏览，供作者榜 / 系列榜使用；`stats.json` 额外记录 `withPixiv` 与三项总量。
- 排行榜逻辑集中在 `src/lib/ranking.ts`，包括综合分 `overallScore` 与指标取值。

## 6. 状态与持久化

| Key                         | 内容                                   | 同步           |
| --------------------------- | -------------------------------------- | -------------- |
| `pising:theme`              | 8 套主题 + `system`，默认 `sakura`     | `storage` 事件 |
| `pising:font-ui`            | 正文字体（6 选 1）                     | `storage` 事件 |
| `pising:font-display`       | 标题字体（6 选 1）                     | `storage` 事件 |
| `pising:favorites:v1`       | `{ id, addedAt, pinned, pinnedAt? }[]` | `storage` 事件 |
| `pising:recent-searches:v1` | 最近 5 条搜索                          | 仅本标签页写   |
| `pising:view:v1`            | `grid` / `list` / `text`               | 仅本标签页     |

- 收藏与主题跨标签页同步；搜索历史 / 视图模式不做跨标签同步。
- 所有写入都包在 `try/catch` 中，隐私模式或配额失败时降级为内存状态。
- 收藏数据不做 id 有效性校验以外的迁移；新增字段需升 key 版本。

## 7. 图片管线

`scripts/build-media.py`：

1. 从 `scripts/source/artworks.meta.json` 读取 166 幅作品与图片文件名；
2. 在 `public/media/<id>/` 找到原图；
3. 为每张图生成 480 / 960 / 1600 / 2400（不超过原宽）的 WebP；
4. 生成 24px LQIP data URI 与主色；
5. 生成多图 ZIP；
6. 输出 `artworks.json` / `authors.json` / `series.json` / `stats.json`。

`scripts/build-brand.py` 额外生成 favicon、PWA 图标、OG 封面与看板娘 WebP。

派生图与 JSON **提交进仓库**，因此 CI 与本地开发不需要 Python；只有改内容时才重新运行管线。

## 8. 构建与部署

```mermaid
flowchart LR
  PR[Pull request] --> CI[CI: lint / format / type / test / build]
  Push[push main] --> Deploy[Deploy workflow]
  Deploy --> Build[Vite build]
  Build --> Post[postbuild: 404 / robots / asset check]
  Post --> Pages[GitHub Pages]
```

- `npm run build` = `vite build && node scripts/postbuild.mjs`。
- postbuild 会把 `index.html` 复制为 `404.html`，并验证全部媒体文件确实在 `dist/`。
- 不再生成 sitemap；robots 为 Disallow: /，页面 Meta 始终 noindex。
- SPA 直接访问深层路径时，Pages 返回 `404.html`，Vue Router 接管。

## 9. 性能策略

- 首屏 Hero 图 `eager` + `fetchpriority=high`，其余图片 lazy。
- 响应式 `srcset` + `sizes`，手机不会下载桌面大图。
- LQIP + 主色背景，加载过程不跳白。
- 路由级拆分；`vue-vendor` 与 `icons` 单独 chunk。
- 收藏 / 搜索 / 筛选均为内存计算（166 条数据），不做多余请求。
- 瀑布流使用 CSS columns，避免 JS 布局计算与滚动抖动。
- 主题 / 字体只改 CSS 变量与 `data-*`，不触发网络请求；缩放窗口不重建组件、不重复请求图片。
- 文本总目录不加载任何图片；多图缩略图/派生图按需加载。

## 10. 已知取舍

| 取舍           | 影响                               | 备注                                                |
| -------------- | ---------------------------------- | --------------------------------------------------- |
| SPA，不做 SSG  | 首屏依赖 JS；分享卡片靠运行时 Meta | 私人画廊主动 noindex，不依赖搜索收录                |
| 原图进仓库     | clone / Actions 体积较大           | 当前 427 MB 媒体 / 403 MB artifact；Pages 上限 1 GB |
| 收藏只在本地   | 换设备不同步                       | 符合“无账号”的定位；支持导出 JSON                   |
| 下载密码在前端 | 不是安全边界                       | 仅减少误触；敏感内容不应放静态站                    |
| 热度双轨       | 旧作品按标签折算，新作品用实际数据 | 榜单分区展示并标注来源；120 件有实际 Pixiv 数据     |
| 不使用 UI 框架 | 组件与样式自行维护                 | 换取更小的包与完全可控的视觉                        |

更细的决策记录见 [decisions.md](decisions.md)。
