# 部署

## 1. GitHub Pages

仓库是用户站点（`Singing-Shadow.github.io`），所以根路径为 `/`，无需设置 Vite `base`。

1. 打开 **Settings → Pages**。
2. **Build and deployment → Source** 选择 **GitHub Actions**。
3. 推送到 `main`，或手动运行 **Deploy to GitHub Pages** workflow。
4. 首次部署完成后访问 <https://singing-shadow.github.io>。

`deploy.yml` 会：

- `npm ci`；
- `npm run build`（含 postbuild 的 404 / robots / 资源校验；不生成 sitemap）；
- `actions/configure-pages`；
- 上传 `dist/` 为 Pages artifact；
- 使用 `actions/deploy-pages` 发布。

> 站点是私人分享画廊：`index.html` 与运行时 Meta 始终带 `noindex, nofollow, noarchive, nosnippet, noimageindex`，`robots.txt` 为 `Disallow: /`。这不能阻止别人直接转发链接，但会尽量降低被搜索引擎收录的概率。GitHub 仓库本身的公开性无法由前端控制。

## 2. 环境变量

| 名称                     | 默认                               | 作用                            |
| ------------------------ | ---------------------------------- | ------------------------------- |
| `SITE_URL`               | `https://singing-shadow.github.io` | 运行时 canonical / 分享链接     |
| `VITE_SITE_URL`          | 同上                               | 运行时 canonical / OG / Twitter |
| `VITE_DOWNLOAD_PASSCODE` | `616`                              | 前端下载密码（非安全边界）      |

在 **Settings → Secrets and variables → Actions → Variables** 添加 `DOWNLOAD_PASSCODE`，workflow 会注入为 `VITE_DOWNLOAD_PASSCODE`。也可以直接改 `deploy.yml` 的默认值。

本地开发可以复制 `.env.example` 为 `.env.local`。

## 3. 自定义域名

1. 在 `public/CNAME` 写入域名（例如 `pising.example.com`）。
2. DNS 添加 CNAME 指向 `singing-shadow.github.io`。
3. 修改 `SITE_URL` / `VITE_SITE_URL` 为自定义域名。
4. 在 Pages 设置中启用 HTTPS。

如果站点部署在子路径（例如项目页 `/<repo>/`），需要：

- 设置 `VITE_BASE=/<repo>/`；
- 作者 / 系列 / 作品 URL 与 `SITE_URL` 使用完整站点地址；
- 检查 `public/site.webmanifest` 的 `start_url` 与图标路径；
- 重新构建并验证刷新深层路由。

## 4. 构建产物

```text
dist/
├─ index.html
├─ 404.html            # SPA fallback，由 postbuild 生成
├─ assets/             # 带 hash 的 JS / CSS
├─ media/              # 原图、WebP、ZIP
├─ brand/ og/ favicon...
├─ robots.txt          # User-agent: * / Disallow: /
└─ .nojekyll
```

`postbuild.mjs` 会验证所有响应式文件、原图与 ZIP 都存在，缺失会让构建失败，避免线上出现空图。它同时复制 404 fallback、写入禁止抓取的 robots，并删除构建目录里可能残留的 sitemap。

CI **不运行** Pixiv 收集、作者抓取或 Python 图片管线：这些都需要本地代理与 Python / Pillow。内容更新要在本地跑完 `collect-round4.py` → `import-round4.py` → `build-media.py`，把原图、派生图、`src/data/*.json` 与来源记录一并提交后，CI 只负责 lint / 测试 / Vite 构建与部署。

## 5. 缓存

- `assets/` 带内容 hash，可长期缓存（GitHub Pages 默认行为）。
- `index.html` / `404.html` 不做长时间缓存；GitHub Pages 的缓存策略不可细调，更新后如遇旧页面可强制刷新。
- `media/` 文件名稳定（不哈希），替换原图后建议改名或重新生成带新尺寸的文件名，避免 CDN / 浏览器缓存旧图。

## 6. 回滚

- 在 Actions 中找到上一次成功的 deploy，重新运行；
- 或 revert 对应提交后推送 `main`；
- Pages 部署是整站替换，回滚会恢复当时的 HTML 与资源。

## 7. 故障排查

| 现象             | 可能原因                                     | 处理                                       |
| ---------------- | -------------------------------------------- | ------------------------------------------ |
| 深层路由 404     | 缺少 `404.html` 或 Pages Source 不是 Actions | 检查 postbuild 与 Pages 设置               |
| 页面空白         | JS 资源 404 / base 配置错误                  | 查看 Network，确认 `VITE_BASE`             |
| 图片 404         | media 未提交 / postbuild 未通过              | 运行 `npm run build` 看校验                |
| 部署很慢         | 521 MB 站点 artifact                         | 正常；可考虑把原图移到对象存储             |
| OG 图不更新      | 社交平台缓存                                 | 换文件名或等待抓取缓存过期                 |
| 下载文件名乱码   | 浏览器对 `download` 的处理                   | 使用 ASCII fallback 或 ZIP                 |
| Actions 权限错误 | Pages 权限 / environment 未配置              | 检查 workflow `permissions` 与 environment |

## 8. 安全与合规

- 不要把真实密钥写进 `VITE_*`；它们会进入客户端 bundle。
- 下载密码只是减少误触，不是访问控制。
- 作品版权归原作者；撤下请求通过私密渠道处理。
- `npm audit` / Dependabot / Dependency Review 用于依赖安全。
