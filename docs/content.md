# 内容维护

## 1. 数据来源

- 元数据：`scripts/source/artworks.meta.json`
- 原图：`public/media/<id>/`
- 生成目录：`src/data/artworks.json`、`authors.json`、`series.json`、`stats.json`
- 构建后校验：`scripts/postbuild.mjs`

`artworks.meta.json` 保留了旧版 `vue-t` 清洗后的 UTF-8 文本，修复了原仓库 `image.json` 中的乱码。

## 2. 元数据格式

```json
[
  {
    "id": 1,
    "name": "Tempest",
    "href": ["/public/image/original/1.jpg"],
    "thumbnailsHref": ["/public/image/thumbnails/1.jpg"],
    "category": "Arcaea",
    "author": "MiyU",
    "label": ["対立(Arcaea)", "对立(Arcaea)", "Arcaea", ""]
  },
  {
    "id": 61,
    "name": "Commission",
    "href": ["/public/image/original/61.webp"],
    "thumbnailsHref": [],
    "category": "Arcaea",
    "author": "MiyU",
    "label": ["女孩子", "Arcaea"],
    "pixiv": {
      "illustId": "151200000",
      "url": "https://www.pixiv.net/artworks/151200000",
      "authorId": "25782197",
      "authorUrl": "https://www.pixiv.net/users/25782197",
      "bookmarks": 2900,
      "likes": 1800,
      "views": 18000,
      "createDate": "2026-01-01T00:00:00+09:00",
      "pageCount": 1,
      "rankingSource": "monthly #12 (2026-08)",
      "syncedAt": "2027-01-02"
    }
  }
]
```

字段说明：

| 字段             | 说明                                                                            |
| ---------------- | ------------------------------------------------------------------------------- |
| `id`             | 唯一整数，决定作品 URL `/works/<id>` 与收录顺序                                 |
| `name`           | 标题；`?`、`…undefined` 会在生成时归一为「无题」/「未命名」                     |
| `href`           | 原图相对路径；脚本只取文件名，在 `public/media/<id>/` 查找                      |
| `thumbnailsHref` | 旧字段，保留兼容，不参与生成                                                    |
| `category`       | 系列名，决定系列页与筛选                                                        |
| `author`         | 作者名，决定作者页与署名                                                        |
| `label`          | 标签数组；空串与 `*` 会被清理，保留顺序                                         |
| `pixiv`          | 可选：Pixiv 作品 ID、来源 URL、作者主页、书签 / 点赞 / 浏览、来源记录与同步日期 |

`pixiv` 字段会在生成时写入 `artworks.json`，并参与排行榜与综合热度（实际书签、点赞、浏览；仅 3 幅无来源旧作继续使用标签推算）。`rankingSource` 中的 `tag <标签> popular (permanent|recent)` 会在生成时转成「高人气标签 · 殿堂 / 近期：<标签>」，`monthly/weekly/daily/rookie` 保持原样。`syncedAt` 是最近一次刷新日期，作品页显示为「数据更新」。

作者资料（简介、主页、Twitter、Pixiv 插画数、`refreshedAt`）放在 `scripts/source/author-profiles.json`，按作者名合并进 `authors.json`；`refreshedAt` 输出为 `profileUpdatedAt`。`totalIllusts` 是 `/profile/all` 中 `illusts` 的键数，不含漫画与小说（UI 写作「Pixiv 插画」）。

## 3. 图片命名

- 单图：`<id>.<ext>`，例如 `16.jpg`、`45.png`、`61.webp`
- 多图：`<id>-<序号>.<ext>`，例如 `59-1.jpg` … `59-4.jpg`、`72-1.webp` … `72-3.webp`
- 扩展名支持 jpg / jpeg / png / webp；脚本会保留原图并按原格式提供下载。
- 新导入的 Pixiv 作品会经 `compress-new-originals.py` 转为最长边 3200px、质量 90 的 WebP，避免仓库被超大 PNG 撑大。
- 多图作品会生成 `public/media/<id>/pising-<id>.zip`。

## 4. 生成流程

```bash
# 首次：把旧图导入 public/media/<id>/
python scripts/build-media.py --source path/to/legacy-picture

# 日常：元数据或原图变更后
python scripts/build-media.py

# 强制重建全部派生图
python scripts/build-media.py --force
```

输出：

- `public/media/<id>/<base>-480.webp / -960 / -1600 / -2400`
- `src/data/artworks.json`（含 LQIP、主色、宽高、体积、srcset）
- `src/data/authors.json` / `series.json` / `stats.json`
- 多图 ZIP

派生规则：

- 目标宽度为 480 / 960 / 1600 / 2400，不超过原图宽度；原图小于等于目标时不放大；
- 与最大目标相差 ≥ 160px 时，额外生成一张原尺寸 WebP；
- WebP 质量：≤1600 为 82，≥1600 为 84；
- LQIP 为 24px 宽、质量 38 的 WebP data URI；
- 主色为缩到 1×1 的平均色（透明图先铺白底）。

## 5. 新增作品

### 从 Pixiv 补充作品

**批量收集（第四轮推荐）**：

```bash
python scripts/collect-round4.py --hours 2   # 写 round4-work/batches、media、authors-staged
python scripts/import-round4.py              # 幂等导入批次、复制原图、合并作者资料
python scripts/build-media.py                # 生成派生图与 src/data
```

`collect-round4.py` 只写 `round4-work/`，不会改仓库；`import-round4.py` 按 `id` 与 `illustId` 去重，跳过不完整条目。批次文件与 `status.json` 用于断点续跑；最终 `collector-summary.json` 记录来源、年份、书签 / 点赞分布与经典作品明细。

**手工补充**：

1. 先用作者名 / 标题在 Pixiv 找到作者主页，把 `作者名 -> pixivUserId / pixivUrl` 写入 `scripts/source/pixiv-authors.json`（或直接写入 `author-profiles.json`）；
2. 下载原图到 `public/media/<id>/`，在 `artworks.meta.json` 追加条目，填写 `pixiv` 字段（含 `bookmarks` / `likes` / `views` / `rankingSource` / `syncedAt`）；
3. 运行：

```bash
python scripts/compress-new-originals.py
python scripts/build-media.py
```

`compress-new-originals.py` 只处理 id >= 61 的新导入文件，不会改写旧归档；`build-media.py` 会为多图作品自动生成 ZIP。`collect-round4.py` 在下载时已经转好 WebP，因此批量路径不需要再运行压缩脚本。

### 刷新 Pixiv 数据与作者资料

```bash
python scripts/enrich-pixiv.py
```

- 遍历 `artworks.meta.json` 中带 `pixiv.illustId` 的作品，刷新实际书签、点赞、浏览、发布日期与页数；
- 同时写入 `syncedAt`（当天日期）；请求失败时保留旧值，不清空；
- 该脚本通过 Clash 的本地代理 `http://127.0.0.1:7890` 访问 Pixiv，需要先运行 Clash；
- 作者资料通过 `/ajax/user/{uid}?full=1` 与 `/ajax/user/{uid}/profile/all` 获取；第四轮刷新结果在 `scripts/source/author-profiles.json`（含 `refreshedAt`），不依赖 `enrich-pixiv.py` 更新作者；
- `totalIllusts` 是 `/profile/all` 返回的插画 ID 数，Pixiv Web 端没有直接字段。

### 旧作品来源回填

```bash
python scripts/merge-legacy-pixiv.py
```

- 读取 `round4-work/legacy-matches.json`（由图像级核验产出），只把可用的 high 与 3 幅页数备注项写入 `artworks.meta.json`（跳过页面失效的 5、55）；
- 跳过 Pixiv 页面已失效的 5、55 与无法匹配的 56；不替换旧图，只补元数据；
- 写入 `scripts/source/pixiv-legacy-matches.json` 作为可复查证据（含相似度、方法、跳过原因）。

### 手工新增

1. 选一个未使用的 `id`，准备原图。
2. 把原图放入 `public/media/<id>/`。
3. 在 `scripts/source/artworks.meta.json` 追加条目。
4. 运行 `python scripts/build-media.py`。
5. 检查：
   - `npm run test:coverage`（目录完整性测试会验证文件存在与统计）；
   - 作品页 `/works/<id>`、系列页、作者页；
   - 移动端 390px 宽度；
   - 深色模式。
6. 更新 `authors.json` / `series.json` 由脚本自动完成，不要手改。
7. 提交时同时包含原图、派生图与 JSON；大文件确认没有被 Git LFS 意外接管。

## 6. 删除 / 替换作品

- 删除条目与 `public/media/<id>` 目录，重新生成 JSON。
- 如果只替换原图，保留同名文件，运行 `python scripts/build-media.py --force`。
- 作品 id 不复用：旧链接会 404，避免分享链接指向不同作品。
- 如果某位作者要求撤下，删除作品与派生图，并在 CHANGELOG 记录（不要公开敏感沟通内容）。

## 7. 热度值

有实际 Pixiv 数据的作品以 `pixiv.bookmarks` 为准；没有来源数据的 3 幅旧作继续从标签数字推算：

- 匹配 `1000收藏`、`5000users入り`、`10000+ bookmarks` 等；
- 取标签中 100–500000 的最大数字；
- 没有相关标签且没有实际数据的作品不进入排行榜；
- 榜单页面注明数据来自 Pixiv 实际书签 / 点赞 / 浏览；综合榜对无实际数据项使用标签折算。

## 8. 系列与作者索引

- `series.json`：系列名、作品数、最高热度、封面 id、主要作者。
- `authors.json`：作者名、作品数、最高热度、最新作品 id、主要系列。
- 索引由脚本按作品目录聚合，不要在组件里重复统计。

## 9. 版权与隐私

- 页面展示作者名与作品标题，不复制 Pixiv 原始简介或评论。
- 不保存访客 IP、账号或行为日志；收藏只存 localStorage。
- 下载密码不是安全措施；不要在静态仓库中放需要保密的原图。
- 撤下请求通过 [SECURITY.md](../SECURITY.md) 的私密渠道处理。
