# 测试

## 1. 工具

- **Vitest 3**：与 Vite 共用配置，原生 ESM。
- **@vue/test-utils**：组件挂载与事件断言。
- **jsdom 27**：DOM / localStorage / matchMedia mock。
- **V8 coverage**：语句、分支、函数、行覆盖率。

配置在 `vitest.config.ts`：

```ts
coverage: {
  include: ['src/**/*.{ts,vue}'],
  exclude: ['src/main.ts', 'src/router/**', 'src/test/**', 'src/data/**'],
  thresholds: {
    statements: 80,
    branches: 78,
    functions: 80,
    lines: 80,
  },
}
```

## 2. 命令

```bash
npm test                 # 单次
npm run test:watch       # watch
npm run test:coverage    # 覆盖率（coverage/）
npm run verify           # lint + format + typecheck + coverage + build
```

## 3. 测试目录

```text
src/
├─ App.test.ts
├─ components/*.test.ts
├─ composables/*.test.ts
├─ data/catalog.test.ts
├─ lib/*.test.ts
├─ views/*.test.ts
└─ test/
   ├─ setup.ts            # matchMedia / IntersectionObserver / localStorage / cleanup
   └─ router.ts           # 内存路由与挂载工具
```

## 4. 覆盖范围

当前：52 个测试文件、294 个测试；语句 / 行 97.52%，分支 87.23%，函数 89.78%。

| 层     | 覆盖内容                                                                                                                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 数据   | 238 / 275 / 161 / 29 统计、唯一 id、图片文件存在、srcset 升序、索引一致性、Pixiv 来源、同步日期、多图页面不重复、43 幅旧作来源、3 幅无来源白名单                                                                   |
| 纯函数 | 搜索打分、筛选、排序、URL 参数、格式化、随机权重与排除、综合分、分享、asset URL                                                                                                                                    |
| 状态   | 收藏持久化 / 跨标签同步 / 清空恢复 / 置顶、8 套主题 / storage、6×6 字体搭配 / storage、搜索历史、视图模式                                                                                                          |
| 组件   | 图片、卡片、列表、文本表、筛选栏、搜索面板、灯箱、下载弹窗、页头页脚、Toast、Font/ThemeSwitcher、MobileTabBar、ShortcutHelp                                                                                        |
| 页面   | 首页、画廊、排行（六榜切换）、文本总目录、收藏、作品、作者（简介展开）、系列、关于、404                                                                                                                            |
| 交互   | VIIM 引路面板、随机推荐卡、搜索 scope / 热门词、收藏图钉、文本视图、随机跳转；PC 快捷键（`?`、`g` 序列、`t`、作品页 `j/k/f/l/d`、灯箱缩放）、移动手势（作品 / 排行滑动、灯箱滑动 / 下滑关闭 / 双击 / 捏合 / 平移） |
| 无障碍 | 弹层焦点、Esc、aria-pressed、可访问名称、键盘导航；帮助 / 灯箱 / 搜索的焦点锁与恢复、缩放按钮可访问名称                                                                                                            |

## 5. 编写测试

- 纯函数优先直接测试，不挂载组件。
- 组件测试使用 `mountWithRouter`（`src/test/router.ts`），它提供内存路由、`v-reveal` 与 Teleport stub。
- 涉及全局单例时，在 `beforeEach` 调用对应 `reset*ForTests()`；`src/test/setup.ts` 已统一处理。
- 需要网络 / 下载时 mock `@/lib/share`，不要真的触发浏览器下载。
- 断言可访问名称与键盘路径，而不只是 class。
- 不要为了覆盖率写无意义快照；优先覆盖分支与错误路径。

## 6. 浏览器验证

jsdom 不计算布局、不加载图片，以下需要手工或真实浏览器：

- 1440 / 1024 / 768 / 390 / 320 宽度与 844×390 横屏下的布局；
- 瀑布流列数、横向筛选 chips 不撑破页面；
- 8 套主题、6×6 字体与默认樱花粉；FOUC 检查；
- 搜索 scope、热门标签、文本目录、六个榜单、作者简介展开、收藏置顶；
- 键盘快捷键：`?` 帮助、`g` 序列与超时、`t` / `Shift+T`、作品页 `j/k/f/l/d`、灯箱 `+/-/0` / 滚轮 / 双击 / 方向键；
- 移动端：底部五点导航与页脚安全距离、全屏搜索关闭按钮、全宽字体 / 主题面板、作品 / 排行滑动、灯箱缩放 / 滑动 / 下滑关闭；
- 窗口比例变化时复用已加载图片（CDP：缩小 / 放大已加载候选均不重复请求）；
- 图片 LQIP → 大图加载；
- 灯箱与下载弹窗的焦点、滚动锁；
- Safari / Firefox 的字体与 `backdrop-filter` 差异；
- Lighthouse 性能 / 可访问性。

第四轮用 CDP 在真实 Edge 中验证（`round4-qa.mjs`，1440×1000 与 390×844）：

- `?` 打开的帮助含 4 组 / 46 个键帽，焦点进入弹层；Esc 关闭后焦点归还；`g g` 跳转画廊并显示等待 Toast；`t` / `Shift+T` 主题正反循环；
- 作品页 `j/k`、`f`（aria-pressed 同步）、`d`（下载弹窗）、`l`（灯箱）；灯箱 `+` 到 150%、`0` 重置、双击 200%、滚轮 172%；
- 移动端作品页 3 图滑动从 1/3→2/3，灯箱左滑 2/3→3/3、下滑关闭、放大按钮 150%、双指捏合 200%，单图作品左滑到下一幅 `/works/207`；
- 移动端底部五点导航、搜索关闭按钮 44×44、主题 / 字体面板左右 12px 内、页脚底部 756px < 导航顶部 766px；各页 `scrollWidth === innerWidth`；无 console error / failed request。
- 独立窄屏 / 横屏审计（`audit-mobile.mjs`）：320×700 与 844×390 下首页、画廊、排行、作品、总目录均无横向溢出，页头 284px / 793px 容器内自适应。

推荐的本地流程：

```bash
npm run build
npm run preview
# 浏览器打开 4173，检查首页、画廊、作品、关于、404
```

## 7. CI

- `ci.yml`：lint → format check → typecheck → coverage → build；上传 coverage artifact。
- `deploy.yml`：main 构建并发布 Pages。
- `codeql.yml`：每周与 PR 的 JS/TS 安全扫描。
- `dependency-review.yml`：PR 依赖变更审查。
- PR 标题由 `action-semantic-pull-request` 校验 Conventional Commits。

## 8. 已知限制

- jsdom 的 `offsetParent` 恒为 null，焦点陷阱的“可见元素”过滤在测试里会退化为容器焦点；真实浏览器行为需手工确认。
- 图片加载、IntersectionObserver、CSS columns 的真实布局不在单元测试范围内。
- 下载密码与文件下载只验证了调用参数，实际浏览器下载行为需手工确认。
