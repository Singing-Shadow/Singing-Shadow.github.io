# Pixiv 收藏与数据维护（第四轮）

第四轮的目标是**把质量再往上提一档，并把“数据”补成可以长期维护的档案**：

- 以 2026 年 12 个月榜作为“年度榜”的代理，补充近期周 / 日 / 新人榜，另从高人气标签的永久殿堂池收入 24 幅历年经典；
- 72 幅新作分 3 批交付，收集任务从 03:24 持续运行到 05:24（至少 2 小时），期间持续刷新榜单、补充 alternates 与心跳；
- 为 46 幅缺少来源的旧作做图像级核验，43 幅补上真实 Pixiv 数据；21 位旧作者完成账号映射；
- 所有有来源的作品统一记录书签 / 点赞 / 浏览 / 发布时间 / 页数 / 来源记录 / 数据更新时间。

## 1. 本轮结果

| 批次 | IDs     | 来源                              | 数量 / 页数 | 书签 min / median / max    | 点赞 min / median / max   | 作者                                      |
| ---- | ------- | --------------------------------- | ----------- | -------------------------- | ------------------------- | ----------------------------------------- |
| 1    | 206–229 | 高人气标签 permanent（12 个标签） | 24 / 26     | 70,889 / 119,496 / 703,774 | 57,303 / 86,565 / 258,733 | 21（16 新 + 5 已有）                      |
| 2    | 230–253 | 2026 monthly 23 + daily 1         | 24 / 26     | 13,879 / 16,234 / 26,578   | 8,841 / 10,524 / 16,868   | 23（14 新 + 9 已有）                      |
| 3    | 254–277 | 2026 monthly 24                   | 24 / 29     | 9,618 / 11,339 / 14,288    | 6,020 / 7,829 / 9,546     | 23（3 幅 pximg 失败后同 ID 替补）         |
| 合计 | 206–277 | 经典 24 + 2026 年 48              | 72 / 81     | 9,618 / 16,234 / 703,774   | 6,020 / 10,524 / 258,733  | 66（45 新 + 21 已有；49 / 72 新作者作品） |

三批都遵循同一条底线：**来源正确、图片可下载、内容安全、不重复**。72 幅全部满足最严 Tier A（书签 ≥6000、点赞 ≥3500、长边 ≥1400、页数 ≤3），没有启用降级档；全部 72 个 `illustId` 与原始 166 幅零重合，作者 ≤2 幅，VOCALOID 3 幅。收集从 03:24:02 运行到 05:25:29，共 **121 分 27 秒**，`complete=true`、`validation.ok=true`、`blockEvents=0`。

最终仓库规模：**238 幅 / 275 张 / 161 位作者 / 29 个系列**；`stats.json` 中书签 6,302,680、点赞 4,436,097、浏览 41,478,190；235 / 238 幅有实际 Pixiv 数据。完整时间线、来源与失败替补见 [pixiv-collection-report.md](pixiv-collection-report.md)。

机器可读的完整结果归档在 `scripts/source/collection-summary-round4.json`（72 条、来源 / 年份 / 经典清单 / 批次统计 / 失败记录）；作者研究与刷新明细在 `author-research-round4.json` / `author-refresh-round4.json`。

## 2. 数据来源

### 2.1 榜单

可用端点：

```text
https://www.pixiv.net/ranking.php?mode=daily|weekly|monthly|rookie&content=illust&p=1&format=json
```

- 每页 50 条；`date=YYYYMMDD` 可指定日期。月榜使用 2026 年 1–12 月的月末日期，共 24 页（每月 2 页）。
- 周榜 4 期、日榜 7 天、新人榜 3 期，共 38 个榜单页、1,931 个去重候选。
- **年榜不可用**：2026-12-31 实测 `mode=annual`、`mode=yearly`、带 `year=` 的变体都返回 404；因此用 12 个月榜的并集作为年度代理。页面与文档都称其为“年度月榜”，不冒充官方年榜。
- 旧的 `/ajax/ranking/illust` 入口仍不可用；榜单中的 `rating_count` 不是收藏数，一律以详情接口为准。

### 2.2 高人气标签与殿堂池

- 标签搜索：`/ajax/search/artworks/{word}`，匿名结果没有可靠收藏排序；读取 `body.popular.permanent` 与 `body.popular.recent` 作为高人气候选。
- `permanent` 是历年殿堂级旧作（2011–2022，书签 3.4 万–70 万），质量信号极强但年份跨度大。本轮把它**只用于第 1 批的 24 幅**（用户确认 B 方案：质量优先，年度与经典兼得）；第 2、3 批只从 2026 月 / 周 / 日 / 新人榜选，`permanent` 仅作极端兜底并会在 summary 中标注。
- 标签源用于 batch1 的 12 个标签：オリジナル、原神、アークナイツ、VOCALOID、Fate、ホロライブ、鬼滅の刃、ウマ娘プリティーダービー、アイドルマスター、東方Project、にじさんじ、チェンソーマン。

### 2.3 详情与作者

- 详情：`/ajax/illust/{id}?lang=zh` → `bookmarkCount` / `likeCount` / `viewCount` / `aiType` / `xRestrict` / `illustType` / `sl` / `pageCount` / `createDate` / `urls.original` / `userId` / `tags.tags`。
- 作者：`/ajax/user/{uid}?full=1&lang=zh` → `name`、`comment`、`webpage`、`social.twitter.url`；`/ajax/user/{uid}/profile/all?lang=zh` → `totalIllusts = len(illusts)`（第三轮语义，不含漫画 / 小说）。
- 旧作图像核验另用到 Pixiv 的 `s_tc` 标题搜索、作者目录与 navirank / bobopic 历史缓存（见第 5 节）。

## 3. 筛选规则

### 3.1 硬条件

1. `xRestrict == 0`、`illustType == 0`、`aiType != 2`；
2. `sl <= 2` 且 `urls.original` 非空（匿名可下载；大量高书签擦边作品 `sl >= 4`、`urls.original=null`，全部排除）；
3. 榜单 `illust_content_type.sexual / grotesque / violent` 均为 false，并做违禁标签二次过滤；
4. 长边 ≥ 1400px；页数 1–3（4 页只在低优先级兜底时允许）；
5. 排除原始 166 幅的 `illustId`，并排除与无来源旧作相同 `title + author` 的候选；
6. 同一作者最多 2 幅（已有作者正常档 ≤1）；VOCALOID / 初音未来最多 8 幅；新作者加权 +400。

原始 166 幅的排除集从 git HEAD 冻结为 `round4-work/baseline-existing.json`，避免 `batch1` 导入后改变后续批次的“已有作品 / 已有作者”口径。

### 3.2 质量排序

候选分数综合实际书签、点赞、来源权重（月榜 / 周榜 / 日榜 / 新人 / 标签）与新作者偏好；详情未拉取的一律不参与排序。门槛按 A→G 逐级放宽（6000/3500 → 4500/3000 → 3500/2500 → 2500/1800 → 1500/1200 → 800/600 → 300/200），实际入选分布见 summary。

### 3.3 三批的差异化策略

- **第 1 批（206–229）**：高人气标签永久殿堂池，24 幅 / 26 张图（1 幅 3 页）。书签 70,889–703,774，点赞 57,303–258,733；21 位作者（16 位新作者 + 5 位已有作者 Rella、torino、絆、藤ちょこ、日下氏），17 / 24 来自新作者。年份 2011–2022（2021 年 13 幅），全部为经典高书签作品；来源记录标为「高人气标签 · 殿堂：…」。
- **第 2 批（230–253）**：2026 月榜（23）+ 日榜（1）；24 幅全部为 2026 榜源，书签 13,879–26,578（中位 16,234），点赞 8,841–16,868；23 位作者（14 位新作者；15/24 幅来自新作者）；无 tag recent / permanent。含 4 幅月榜 #1、4 幅月榜 #2，另有 2 幅多页作品。
- **第 3 批（254–277）**：2026 月榜 24 幅；书签 9,618–14,288（中位 11,339），点赞 6,020–9,546；23 位作者；29 页（1 幅 3 页、3 幅 2 页、20 幅单页）；无 tag recent / permanent。3 幅因 pximg 返回截断图片失败，按同 ID 用 2026 月榜替补（#255→140549130、#264→143062130、#272→140570627），失败记录保留在 `collector-summary.json.failures`。
- 经典池出现 70 万书签的 Hiten《❀❀❀》，会显著抬高排行榜头部；这是有意的“质量锚点”，不是 2026 年新作。页面通过来源记录明确区分。

## 4. 作者资料

- 原有 95 位作者全部刷新：95/95 成功，简介 / Twitter / 主页 / 插画数均保留旧值并更新；`refreshedAt = 2027-01-02`。
- 21 位旧作者全部确认 Pixiv 账号：Mika Pikazo、杏飴、potg（ぴおてぐ）、白夜ReKi、米山舞、そんぶん、TM、Zichuan、ききのき、九條、美和野らぐ、CAISENA、Uroam、orz、にじはしそら🐧、雪降つゆ、Mohu Tando、ayu🐟、kouya、村カルキ、金涛。证据（名称、简介、Twitter、历史作品标题 / 标签 / 尺寸）归档在 `scripts/source/author-research-round4.json`（刷新明细在 `author-refresh-round4.json`）。
- 原有 116 位作者全部有 Pixiv 映射，并随新作扩展到 **161 位**：全部有 Pixiv 主页、插画数与 `refreshedAt`；bio 150、Twitter 139、个人主页 82。新批次 66 位作者（45 位新作者 + 21 位已有作者）全部补齐资料。
- `totalIllusts` 仍为 `len(illusts)`，UI 写作「Pixiv 插画」，避免把漫画 / 小说算进去。`refreshedAt` 输出为 `profileUpdatedAt`，作者页显示“资料更新于 2027-01-02”。
- 风险项已人工复核：雪降つゆ、kouya 当前作品不可见（历史索引确认）；ayu🐟 现存仅 2 件；金涛 1 件、九條 5 件；账号映射有交叉证据，旧作匹配另有图像校验。

## 5. 旧作品来源回填

46 幅无 `pixiv` 的旧作中：

| 结果                                  | 数量 | 处理                                         |
| ------------------------------------- | ---- | -------------------------------------------- |
| 图像级 high                           | 42   | 40 幅写入（5、55 的 Pixiv 页面已失效，跳过） |
| review（p0 完全一致、Pixiv 现为多页） | 3    | 4、13、15 只补元数据，不替换旧图             |
| unmatched                             | 1    | 56（ayu🐟《親愛なるキミ》）保持无来源        |

- 最终 **43 幅**旧作补上 Pixiv 数据，仅 5、55、56 仍无来源。
- 验证方法：标题 / 作者候选 → 下载 Pixiv p0 缩略图 → 与本地 1600px 封面做 64×64 灰度直接缩放相关、中心裁切相关、32×32 RGB 相关与宽高比差；45 幅找到的封面相似度为 **0.9996–1.0000**，同作者次优候选最高 0.59，不存在模糊边界。
- 页数差异：4→93413312 现 4 页、13→101733334 现 2 页、15→104876902 现 3 页，旧归档仅首图；不补齐旧图，只补元数据。
- 跳过：5→89952677（navirank 图相似度 1.0，但现页面 404、标题/标签有差异）、55→119902383（图相似度 0.9997，但现页面 404）、56（未找到）。
- 证据文件：`scripts/source/pixiv-legacy-matches.json`；原始相似度矩阵与缓存位于临时目录 `round4-work/legacy-*.json`（不提交）。
- 逐幅核对表与备注见 [pixiv-legacy-verification.md](pixiv-legacy-verification.md)。

## 6. 写入的数据

作品 `pixiv` 字段：

| 字段                            | 说明                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `illustId` / `url`              | 来源与链接                                                                                             |
| `authorId` / `authorUrl`        | 作者 Pixiv ID 与主页                                                                                   |
| `bookmarks` / `likes` / `views` | 抓取时点的实际数据（2027-01-02 刷新）                                                                  |
| `createDate` / `pageCount`      | 发布时间与 Pixiv 页数                                                                                  |
| `rankingSource`                 | `monthly #…` / `weekly #…` / `daily #…` / `rookie #…`，或 `高人气标签 · 殿堂：<标签>`；无来源为 `null` |
| `syncedAt`                      | 最近一次刷新日期，作品页显示「数据更新」                                                               |

作者档案（`scripts/source/author-profiles.json`）包含 `pixivUserId` / `pixivUrl` / `bio` / `webpage` / `twitterUrl` / `totalIllusts` / `refreshedAt`，并保留研究时的 `pixivName` / `avatarUrl` 供后续使用；`build-media.py` 只输出界面需要的字段。

## 7. 图片处理

- 新原图统一转 WebP：最长边 ≤3200px、质量 90；单页 `<id>.webp`，多页 `<id>-2.webp` 等；
- p0 用 `img-original`；p1+ 用 `img-master/..._pN_master1200`，并逐页校验 SHA-256 / 像素哈希，避免 `img-original` 回落成 p0；
- 派生 480 / 960 / 1600 / 2400（按原宽）WebP、LQIP、主色；多图自动 ZIP；
- 收集阶段下载失败或重复页会重试并换候选；最终 `collector-summary.json` 记录 errors / failures / alternates。

## 8. 已知限制

- 书签 / 点赞 / 浏览是抓取时点的数据；`scripts/enrich-pixiv.py` 可再次刷新并更新 `syncedAt`。
- 年榜端点不存在，12 个月榜是代理而非官方年度排名；高人气标签殿堂作品并非 2026 年新作，来源记录已区分。
- 匿名详情偶发软封（200 但 `error=true`）；脚本有 canary、退避与重试，最终以 ready 校验为准。
- 违禁标签使用保守的子串匹配，曾误伤 `ロンググローブ`、`ゴスロリ` 等含敏感子串的标签（相关候选未进入 72 幅交付）；后续复用脚本时建议改为整词匹配。
- 5、55 的 Pixiv 页面已失效、56 无法匹配；它们保持无来源，不显示虚假链接或数据。
- 3 幅 review 旧作的旧归档只有首图；页面仍显示旧归档图像数量，不自动下载 Pixiv 新页。
- `totalIllusts` 只统计插画，不含漫画 / 小说；Pixiv 隐藏 / 删除作品会导致数值小于历史。

## 9. 入口

- [Pixiv 日榜](https://www.pixiv.net/ranking.php?mode=daily&content=illust)
- [Pixiv 周榜](https://www.pixiv.net/ranking.php?mode=weekly&content=illust)
- [Pixiv 月榜](https://www.pixiv.net/ranking.php?mode=monthly&content=illust)
- [Pixiv 新人榜](https://www.pixiv.net/ranking.php?mode=rookie&content=illust)
- [Arcaea Wiki · VIIM](https://wiki.arcaea.cn/index.php?title=VIIM)
