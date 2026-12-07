# 贡献指南

Pising 是一份个人插画收藏，也是一个认真维护的静态站点。欢迎修复 bug、改进无障碍与性能、补充文档，或在 Issue 中讨论体验。

## 开始之前

- 先搜索现有 Issue / PR，避免重复。
- 涉及视觉或交互的较大改动，请先开 Issue 说明方向。
- 作品版权属于原作者。请不要提交来源不明、需要授权或涉及敏感内容的图片。
- 如果要撤下某幅作品，请通过 [SECURITY.md](SECURITY.md) 中的私密渠道联系，不要在公开 Issue 里贴版权材料。

## 环境

- Node.js >= 22.12（CI 使用 24 LTS）
- npm >= 10
- Python 3.11+ 与 Pillow（只有重建图片资源时需要）

```bash
npm ci
npm run dev
```

## 分支与提交

- 从 `main` 拉出功能分支：`feat/…`、`fix/…`、`docs/…`、`chore/…`。
- 提交信息使用 Conventional Commits：
  - `feat: add series filter to gallery`
  - `fix: keep focus inside the lightbox`
  - `docs: document the media pipeline`
  - `ci: cache npm dependencies`
- 一个提交只做一件事；不要在同一提交里混入大范围格式化和业务改动。

## 提交前自检

```bash
npm run verify
```

等价于：

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test:coverage
npm run build
```

## 内容与静态资源

新增作品时：

1. 准备原图（jpg / png），文件名与作品 id 对应，例如 `1.jpg`、`59-1.jpg`。
2. 把原图放进 `public/media/<id>/`。
3. 更新 `scripts/source/artworks.meta.json`（标题、作者、系列、标签、图片列表）。
4. 运行 `python scripts/build-media.py` 生成响应式 WebP、LQIP、主色与 `src/data/*.json`。
5. 运行 `python scripts/build-media.py --force` 可强制重建全部派生图。
6. 检查 `npm run test:coverage` 中的目录完整性测试是否通过。

详见 [docs/content.md](docs/content.md)。

## 代码约定

- Vue 3 组合式 API + `<script setup lang="ts">`，严格类型，不使用 `any`。
- 样式使用 CSS 变量（`src/assets/styles/tokens.css`），组件内使用 scoped CSS。
- 交互元素必须有可访问名称、键盘可达；新弹层要处理焦点与滚动锁。
- 新增业务函数至少配套一个单元测试；新增页面至少覆盖渲染与一个交互路径。
- 不要降低 `vitest.config.ts` 中的覆盖率阈值。

## Pull Request

- 填写 PR 模板，附上截图（桌面 + 移动，必要时深浅色）。
- CI 必须全绿；PR 标题必须符合 Conventional Commits。
- 维护者可能会 squash merge。

## 行为准则

参与本项目即表示同意遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。
