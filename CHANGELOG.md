# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [1.1.0] - 2026-12-09

### Added

- 新增“樱花粉”主题，沿用旧站粉色气质并重新调整对比度；页头改为四主题菜单（浅色 / 樱花粉 / 深色 / 跟随系统）。
- 通过 Clash 访问 Pixiv，补充 16 幅同作者作品，记录实际书签、浏览、来源链接与作者主页。
- 作者页增加 Pixiv 主页入口；作品详情增加 Pixiv 来源与书签数据。
- 首页“本期精选”改为大幅主卡 + 右侧双卡布局；热度榜改为冠军展台 + 双 runner 卡。
- 关于页“界面与气质”改为全宽布局，修复 tech 卡片被挤到窄列的问题。
- 收藏页文本换行、列表 / 排行榜行 Tag 宽度与网格对齐优化。
- 横屏 / 竖屏 / 超宽屏增加独立布局规则，调整尺寸时复用已加载图片。
- 友情链接新增题库答题系统与 `wiki.arcaea.cn`；首页看板娘换成 Partner 93。

### Changed

- 全站字体收敛为 Microsoft YaHei / PingFang SC 系统无衬线，移除 Instrument Serif 与字体下载。
- 新导入 Pixiv 原图统一转为高质量 WebP，避免仓库被超大 PNG 撑大。
- 作品数从 60 增至 76，图像从 64 增至 86；测试更新至 153 个。

### Fixed

- 修复卡片收藏按钮在部分层叠场景下点击失效的问题（提升按钮层级）。
- 修复列表 / 排行榜行 grid 列数与实际子元素不匹配导致的 Tag 挤压。
- 修复关于页 tech 网格落入错误列、宽度过窄的问题。

## [1.0.0] - 2026-12-08

### Added

- 全新的 Vue 3 + TypeScript + Vite 单页应用，替换旧的静态 HTML / jQuery 脚本。
- 画廊：响应式瀑布流、系列 / 作者 / 标签筛选、搜索、排序、网格与列表视图、分页加载。
- 作品详情：多图切换、元数据、标签、作者入口、相关作品、上一幅 / 下一幅、灯箱。
- 搜索面板（Ctrl / Cmd + K）：作品、作者、系列、标签分组结果与键盘导航。
- 作者页、系列页、热度榜（基于 Pixiv 收藏标签推算）。
- 收藏夹：localStorage 持久化、跨标签同步、导出 JSON、清空撤销。
- 浅色 / 深色 / 跟随系统主题，首屏无闪烁，跨标签同步。
- 原图下载密码弹窗；多图作品提供预生成的 ZIP。
- 404 页面、随机作品、回到顶部、Toast、减少动效与键盘操作。
- 图片管线：480 / 960 / 1600 / 2400 WebP、LQIP、主色、响应式 `srcset`、OG 封面与品牌图标。
- Vitest 单元 / 组件测试与覆盖率阈值；ESLint、Prettier、vue-tsc。
- GitHub Actions：CI、GitHub Pages 部署、CodeQL、依赖审查、Dependabot。
- Issue / PR 模板、CODEOWNERS、贡献指南、安全策略、行为准则、文档。

### Changed

- 作品元数据改用规范的 UTF-8 JSON 目录，修复旧版乱码标题。
- 画廊标识保留 Pising 与看板娘 Kou，视觉改为 Pixiv 灵感的蓝 / 樱花粉体系。
- 原图、缩略图、品牌资源全部本地化，不再依赖外部图片服务。

### Removed

- 旧的 `html/`、`css/`、`js/`、`dist/` 构建产物与 `webpack` bundle。
- 旧的静态列表页与外部 FRP API 依赖。
