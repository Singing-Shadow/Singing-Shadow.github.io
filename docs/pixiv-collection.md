# Pixiv 收藏与数据维护（第三轮）

第三轮的核心目标不是“再多收几张”，而是把收藏从“按作者扩展”升级为**按质量与数据筛选**：
优先 Pixiv 日 / 周 / 月榜与高人气标签，逐件读取详情数据，再决定是否收入。

## 1. 数据来源

### 1.1 榜单

可用端点为：

```text
https://www.pixiv.net/ranking.php?mode=daily|weekly|monthly|rookie&content=illust&p=1&format=json
```

- 每页 50 条；`daily` / `weekly` 共 500 条，`monthly` 240 条，`rookie` 300 条；`date=YYYYMMDD` 可指定日期。
- 旧的 `/ajax/ranking/illust` 入口目前全部 404。
- 榜单里的 `rating_count` **不是**收藏数，不能直接用来排序；本轮一律以详情接口的 `bookmarkCount` / `likeCount` / `viewCount` 为准。

### 1.2 高人气标签

搜索端点：

```text
https://www.pixiv.net/ajax/search/artworks/{word}?word=...&s_mode=s_tag&type=all&lang=zh
```

- 必须用 `s_mode=s_tag` 做标签精确搜索；多词用 `s_tc` 往往返回 0。
- 使用 `Arcaea10000users入り`、`東方Project10000users入り`、`ポケモン10000users入り`、`崩壊：スターレイル10000users入り`、`推しの子10000users入り`、`四月は君の嘘10000users入り`、`らき☆すた10000users入り`、`オリジナル10000users入り` 等。
- `初音ミク10000users入り` / `初音ミク1000users入り` 并不存在，因此改为扫描 `10000users入り` 后按 `初音ミク` 标签过滤；Miku 最终硬上限 6 件。
- 搜索列表的 `bookmarkData` 常为 `null`，仍需逐件请求详情。

### 1.3 作者资料

- `GET /ajax/user/{uid}?full=1&lang=zh`：`comment`（简介）、`webpage`、`social.twitter.url`；
- `GET /ajax/user/{uid}/profile/all?lang=zh`：全量作品 ID，可用 `len(illusts)` 推导 `totalIllusts`；
- `/ajax/user/{uid}/profile?lang=zh` 已 404；`/profile/top` 不含简介与社交链接。

## 2. 筛选规则

1. **硬条件**：`xRestrict == 0`、`illustType == 0`、`aiType != 2` 且标签不含 AI 生成提示、`pageCount <= 3`、长边 ≥ 1400px、非 unlisted / masked。
2. **质量门槛**：`bookmarks >= 1500` 且 `likes >= 1000`。最终入选 90 件：书签 1,565–31,565（中位 11,582），点赞 1,117–24,548（中位 7,890）。
3. **内容软约束**：在非 R-18 的前提下，对含强性暗示标签的高人气候选跳过；轻度标签保留并记录，供二次筛选。
4. **去重**：排除现有目录的 illustId、作者与同名标题；本轮新增作者全部为新作者。
5. **多样性**：同一作者最多 2 件，优先每位 1 件；Miku 最多 6 件。
6. **入榜优先**：42 件来自日（8）/ 周（14）/ 月（20）榜，其余来自标签搜索；榜单来源写入 `pixiv.rankingSource`。

## 3. 分类

本轮 90 件的分类分配：

| 分类             | 数量 | 分类         | 数量 |
| ---------------- | ---- | ------------ | ---- |
| 原创             | 12   | Blue Archive | 11   |
| 崩坏：星穹铁道   | 10   | 原神         | 7    |
| Arcaea           | 6    | 初音ミク     | 6    |
| 推しの子         | 6    | 东方Project  | 5    |
| Pokemon          | 4    | 四月は君の嘘 | 4    |
| Fate/Grand Order | 3    | 明日方舟     | 2    |
| らき☆すた        | 2    | 其他         | 12   |

- 原有 10 个系列全部保留；新增 `初音ミク`、`Blue Archive`、`原神`、`Fate/Grand Order`、`明日方舟`、`其他`。
- `けいおん!` 与 `Charlotte` 没有 10000 / 5000 / 1000users入り 标签，基础标签下最高书签分别只有 58 / 57，未达到质量门槛，因此本轮没有新增。
- Miku 共 6 件新增（另有上一轮已有的 1 件生日图），整体占比约 4%，不会喧宾夺主。

## 4. 写入的数据

每个新作品在 `artworks.meta.json` 中记录：

| 字段                                     | 说明                                        |
| ---------------------------------------- | ------------------------------------------- |
| `name` / `author` / `category` / `label` | 标题、作者、系列与标签                      |
| `pixiv.illustId` / `url`                 | 作品来源与链接                              |
| `pixiv.authorId` / `authorUrl`           | 作者 Pixiv ID 与主页                        |
| `pixiv.bookmarks` / `likes` / `views`    | 抓取时点的实际数据                          |
| `pixiv.createDate` / `pageCount`         | 发布日期与页数                              |
| `pixiv.rankingSource`                    | 如 `weekly #3 (2026-12-13)`，没有入榜则为空 |

`build-media.py` 会把这些字段写入 `artworks.json`，并汇总为：

- `authors.json`：每位作者的作品数、最高热度、书签 / 点赞 / 浏览合计、简介、外部链接、Pixiv 作品总数；
- `series.json`：每个系列的计数、书签 / 点赞 / 浏览合计与代表作者；
- `stats.json`：`bookmarks` / `likes` / `views` / `withPixiv` 等总量。

## 5. 图片处理

- 原图下载后统一转为 WebP：最长边 3200px、质量 90；单页 / 多页分别命名 `<id>.webp`、`<id>-<page>.webp`；
- 派生 480 / 960 / 1600 / 2400（不超过原宽）WebP 与 LQIP，多图自动 ZIP；
- 上一轮 61–76 号中，70 号曾因并发抓取写入了错误图片，本轮已重新下载并替换，见 `public/media/70/`；
- **多图页修复**：Pixiv 的 `img-original` 对 p1 / p2 有时会回落到 p0，导致多图作品出现相同页面。本轮对 16 件多图作品（63、64、72、73、87、89、90、95、105、109、168、170、173、175、177、204）的后续页面改用 `img-master`（1200px）重新下载，重新生成派生图、ZIP，并在测试中加入“多图每页哈希必须不同”的回归检查；
- 新批次 90 件中 77 件单页、8 件 2 页、5 件 3 页，共 108 张新增图像；90 件全部入库。

## 6. 已知限制

- 书签 / 点赞 / 浏览是**抓取时点**的数据，Pixiv 之后仍会变化；`scripts/enrich-pixiv.py` 可重新刷新。
- `totalIllusts` 为 `/profile/all` 的键数推导值，可能与 Pixiv 个人页显示略有差异。
- 部分高人气作品带轻度性暗示标签（水着 / 谷間 / 腋 等），已按非 R-18 规则保留，并在筛选报告里记录；如不希望出现，可在元数据中手动移除。
- 榜单只取各 mode 的第 1 页，因此是“高质量样本”，不是全站完整排名；页面上的排行榜也明确标注为浏览入口而非官方排名。
- 旧作品（前两轮及更早）缺少实际 Pixiv 数据时，综合榜按标签热度折算；收藏 / 点赞 / 浏览榜不会收录它们。

## 7. 入口

- [Pixiv 日榜](https://www.pixiv.net/ranking.php?mode=daily&content=illust)
- [Pixiv 周榜](https://www.pixiv.net/ranking.php?mode=weekly&content=illust)
- [Pixiv 月榜](https://www.pixiv.net/ranking.php?mode=monthly&content=illust)
- [Arcaea Wiki · VIIM](https://wiki.arcaea.cn/index.php?title=VIIM)
