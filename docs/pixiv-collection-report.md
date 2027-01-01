# Round 4 Pixiv Collector — Final Report

生成时间：2027-01-02 05:28 +08:00
工作目录：`round4-work`（脚本：`scripts/collect-round4.py`，命令：`python scripts/collect-round4.py --hours 2`）

## 1. 运行时间线

| 时间        | 事件                                                                                                                                                                                                  |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 03:24:02    | Lead 首次启动（pid 16604）；initial scan：38 个榜单页（12 月榜 ×p1/p2 + 4 周榜 + 7 日榜 + 3 新人榜）+ 26 个标签 popular 列表；候选 1,931                                                              |
| 03:29:45    | 初始优先池 enrich 完成（282 个），batch-1 选定 IDs 206–229                                                                                                                                            |
| 03:37:02    | **BATCH 1 READY**（24 幅经典；下载耗时约 13 分钟，pximg 偶发慢连接）                                                                                                                                  |
| 03:37:37    | Lead 第 1 次重启（pid 16284），为启用 batch-2/3 的“2026 榜源优先”策略；batch-1 文件/媒体逐字节未变                                                                                                    |
| 03:50–03:52 | 发现并修复 `run()` 漏调 `_load_repo_data()` 的 bug；建立冻结基线 `baseline-existing.json`（来自 git HEAD 的原始 166 作品）；剔除 7 个误入候选池的已有作品/旧作；校正 authors-staged 的 newAuthor 标记 |
| 03:52:17    | Lead 第 2 次重启（pid 5856，最终进程）                                                                                                                                                                |
| 04:09:04    | batch-2 选定 IDs 230–253（24/24 为 2026 monthly/daily 榜源）                                                                                                                                          |
| 04:24:58    | **BATCH 2 READY**（elapsed 60m55s）                                                                                                                                                                   |
| 04:59:06    | batch-3 选定 IDs 254–277（24/24 为 2026 monthly 榜源）                                                                                                                                                |
| 05:25:04    | **BATCH 3 READY**（elapsed 121m01s；3 幅截断失败已被同 ID 替补）                                                                                                                                      |
| 05:25:29    | `collector-summary.json` 写出，`complete=True`、`validation.ok=True`；进程正常退出、锁释放；elapsed 121m27s                                                                                           |

计划结束时间 05:24:02；实际收尾 05:25:29（因 batch-3 下载与替补略延后 87 秒）。最终状态 `phase=done`、`readyCount=72`、`batchesReady=[1,2,3]`。

## 2. 交付结果

- **72 幅**，IDs **206–277** 连续；`batches/batch-1.json`（206–229）、`batch-2.json`（230–253）、`batch-3.json`（254–277）；`ready.json` 含 72 条完整 entries；`state.json`/`candidates.json`/`alternates.json`/`collector-summary.json` 已就绪。
- **媒体**：`media/<id>/<id>.webp`（多页 `<id>-2.webp`、`<id>-3.webp`），共 **81 页 / 72 目录 / 42,607,402 bytes（40.63 MB）**；全部 WebP RGB、quality 90、最长边 ≤3200；p0 原尺寸、多页 p1+ 从 `img-master/..._pN_master1200` 获取（1200px 长边，与既有合集一致）。`href` 为 `/public/image/original/<id>.webp` 顺序 p0,p1,…
- **内容**：65 幅单页、5 幅 2 页、2 幅 3 页（#221、#257）；所有多页逐页 raw SHA-256 与 32×32 像素哈希互不相同；无分页回落重复。
- **校验**：最终 `validation = {ok: true, issues: [], entries: 72, ids: [206, 277], vocaloid: 3, authorCount: 66}`；独立审计脚本复核：72 条 ID 连续、illustId 唯一、与原始 166 的 illustId 重合 0、title+author（仅对旧无 pixiv 作品）重合 0、每个作者 ≤2、文件齐全且 WebP 校验通过、authorProfile 字段齐全。

### 质量分布（全部 72 幅）

| 指标                      | min    | median  | max       | mean      |
| ------------------------- | ------ | ------- | --------- | --------- |
| bookmarks                 | 9,618  | 16,234  | 703,774   | 56,344.5  |
| likes                     | 6,020  | 10,524  | 258,733   | 39,010.3  |
| views                     | 45,567 | 147,108 | 2,095,158 | 368,119.7 |
| 原图长边（detail 元数据） | 1,401  | 2,338   | 9,034     | 2,785.2   |

- **全部 72 幅满足 tier A**：bookmarks ≥6,000、likes ≥3,500、原图长边 ≥1,400、页数 ≤3。未启用 B/C/D/E/F/G 降级档。
- 2026 年 48 幅：bookmarks 9,618–26,578（median 14,055）；经典 24 幅：bookmarks 70,889–703,774（median 119,496）。
- 作者：**66 位**（新作者 **45** 位、已有作者 21 位）；新作者作品 **49/72（68.1%）**；作者最多 2 幅（Rella、torino、lack、ABP_ART、hinto、休嫁一慧 等为 2 幅）。
- VOCALOID/初音：**3 幅**（#209 Rella「glow」、#214 Rella「never ender」、#265 kieed「儿童节」），≤8。

### 来源分布（`selection.bySource` / `bySourceDetail`）

| 来源                                   | 数量                                                         |
| -------------------------------------- | ------------------------------------------------------------ |
| tag popular (permanent) 经典           | 24（全部在 batch-1）                                         |
| monthly（2026 月榜）                   | 47                                                           |
| daily（2026 日榜）                     | 1（#249 Mika Pikazo「ファム・スール」，daily #1 2026-12-25） |
| weekly / rookie / tag recent           | 0                                                            |
| tag permanent 在 batch-2/3 的 fallback | **0**                                                        |

按批：

- **batch-1（206–229）**：24/24 tag permanent 经典；bookmarks 70,889–703,774（min/median/max = 70,889 / 119,496 / 703,774）；likes 57,303–258,733；pages 26；新作者作品 17/24；作者 21（16 新 + 5 已有）。
- **batch-2（230–253）**：24/24 2026 榜源（monthly 23 + daily 1）；bookmarks 13,879–26,578（median 16,234）；likes 8,841–16,868；pages 26；新作者作品 15/24；作者 23；VOCALOID 0。
- **batch-3（254–277）**：24/24 2026 榜源（全部 monthly）；bookmarks 9,618–14,288（median 11,339）；likes 6,020–9,546；pages 29；新作者作品 17/24；作者 23；VOCALOID 1。

### 年份分布（`selection.byYear`）

| 年份     | 数量   |
| -------- | ------ |
| 2011     | 1      |
| 2015     | 1      |
| 2017     | 1      |
| 2018     | 2      |
| 2019     | 3      |
| 2020     | 2      |
| 2021     | 13     |
| 2022     | 1      |
| 2026     | 48     |
| **合计** | **72** |

### 经典集群（`selection.classics`）

- `count = 24`，全部 `tag popular(permanent)`，`inBatch1 = 24`、`inLaterBatches = 0`；全部为 2026 年以前作品（2011–2022）。
- 来源标签（`byTag`，按作品数）：ウマ娘プリティーダービー 6、ホロライブ 3、東方Project 3、原神 2、アークナイツ 2、VOCALOID 2、オリジナル 1、Fate 1、鬼滅の刃 1、アイドルマスター 1、にじさんじ 1、チェンソーマン 1。
- 经典作品清单（id / illustId / 作者 / 标题 / 年份 / bookmarks / 来源标签）在 `collector-summary.json → selection.classics.works`，24 条；`byYear`、`byTag`、`byBatch` 同处。
- 其余经典候选（如 187k 书签的 呪術廻戦 作品 78510327 等）按决定 B 未进入 batch-2/3，保留在 `alternates.json`（pool 772，展示前 100；top 含 tag permanent 的剩余经典），lead 如需替换可按 alternates 调整。

## 3. 失败与替补

以下 3 幅在下载阶段因 pximg 返回**截断图片**（`OSError: image file is truncated`）失败，已记录在 `collector-summary.json → failures`，未写入任何 batch；脚本用同 ID 替补（均为 2026 monthly 榜源）：

| 槽位 | 失败 illustId | 失败原因             | 替补 illustId | 替补作者 / 标题             | 替补来源              |
| ---- | ------------- | -------------------- | ------------- | --------------------------- | --------------------- |
| #255 | 139554244     | truncated (41 bytes) | 140549130     | Hinaki / ❤️                 | monthly #40 (2026-02) |
| #264 | 139455573     | truncated (0 bytes)  | 143062130     | アボガド6 / ニーナ          | monthly #34 (2026-04) |
| #272 | 139441759     | truncated (21 bytes) | 140570627     | ハブリー / ブルーアーカイブ | monthly #27 (2026-02) |

其他统计：`blockEvents = 0`（无 Pixiv 软封）、`failures = 3`（均下载阶段）、详情失败 0。

## 4. 筛选口径与候选池

- 候选池：**1,931** 条候选；详情已拉 **1,233**；最终状态：selected 72、enriched 769、failed_download 3、rejected 1,087；合格池 844（含 selected/failed）；`alternates.json` pool = 772（enriched 769 + failed_download 3）。
- 扫描来源：12 个月榜（20260131–20261231，各 p1/p2，共 24 页）、4 个最新周榜（20261231/20261224/20261217/20261210）、7 个日榜（20261225–20261231）、3 个新人周榜（20261231/20261224/20261217）、26 个高人气标签的 `popular(recent+permanent)`。匿名搜索 API 不返回收藏数也不按热度排序，故标签热度取自 `body.popular` 再用详情 API 排序。
- 硬过滤：原始 166 作品排除（illustId；旧的无 pixiv id 作品按 title+author）；榜单 `sexual/grotesque/violent=false`；详情 `xRestrict=0`、`aiType≠2`、`illustType=0`、`sl≤2`、`urls.original` 非空；原图长边 ≥1,400；页数 1–3（4 页仅 D+ 兜底，最终未用）；违禁标签过滤；AI 生成排除。
- 被拒原因 top：ranking_sexual 402、long_edge_lt_1400 187、too_many_pages 179、sensitive_level_4 122、sensitive_level_6 58、not_illust 43、banned_tag 系列（ロリ 31、ロンググローブ 16、おねショタ 3、ショタ 3、ロリポップ 2、ゴスロリ 2、男根のメタファー 1、レースグローブ 1、和ロリ 1）、no_original_url 9、existing_illust 6、ai_generated 3、existing_title_author 1（基线修复后共 7 个已有候选被剔除）。
- **关于违禁标签的保守匹配（供复核）**：`banned_tag` 对短词做子串匹配，因此“グロ”误伤了 `ロンググローブ`(16)、`レースグローブ`(1)，“ロリ”误伤了 `ロリポップ`(2)、`ゴスロリ`(2)。这些被拒作品不在最终 72 幅/alternates 中（最终 72 幅校验均通过），属于过度保守，不影响交付作品的安全性；如后续复用脚本，建议把 `グロ`/`ロリ` 改为整词匹配（本次为保持已交付结果与筛选记录一致，未追加修改）。
- 质量档（bookmarks/likes）：A 6000/3500、B 4500/3000、C 3500/2500、D 2500/1800、E 1500/1200、F 800/600、G 300/200；本次全部来自 A 档。
- 计分：`bookmarks + 0.5*likes + max(来源排名加分) + 400*新作者`；月榜 `(60-rank)*8`、周榜 `(51-rank)*6`、日榜 `(51-rank)*5`、新人 `(51-rank)*7`、标签 recent +45 / permanent +25。
- 约束：本轮作者 ≤2；已有合集作者在正常档 ≤1（**例外：batch-1 因 bug 修复前选出的 Rella×2、torino×2 保留**，仍满足用户“每作者≤2”）；VOCALOID ≤8；新作者 +400 分并优先。
- 批次严格按质量降序：batch-2/3 分数不超过上一批最低分（floor）；batch-1 floor = `[100952.5, 70889, 59277]`；batch-2 floor 之后用于 batch-3。批次内 ID 由高到低分配。

## 5. 修复记录（重要，供文档/复盘）

1. **`run()` 漏调 `_load_repo_data()`**（第一、二版进程受影响）：导致原始 166 排除集、已有作者集合、已有作者资料均未加载。
   - 影响：batch-1 虽与原始 166 无 illustId/title+author 重合，但 24 位作者被全部当成新作者；实际 batch-1 为 21 位作者 = 16 新 + 5 已有（Rella、torino×2、絆、藤ちょこ、日下氏 共 7 幅），新作者作品 17/24（70.8%）。
   - batch-2 若按旧进程会选进已有作品 144370077「34日目 いますぐ輪廻」；已 enrich 池中还有 6 个已有 illustId + 1 个旧 title+author 可被 batch-2/3 选中。修复后在 resume 时剔除 7 个。
2. **冻结基线** `baseline-existing.json`：来自 git HEAD 原始 166 作品/120 pixivId/95 作者/95 资料；后续重启优先读取它，因此运行中把 batch-1 导入 `src/data/artworks.json` 不改变本轮的排除集与“新作者”判定。
3. **`_apply_baseline_filters()`**：resume 时重新校验已 enrich 候选（剔除 7 个）；**`_reset_invalid_in_progress_batches()`** 处理未完成批次的失效槽位；**`_load_staged()`** 按基线校正 authors-staged 的 newAuthor（已有作者 7 位标 false：CAISENA、Mika Pikazo、Rella、torino、日下氏、絆、藤ちょこ；其余 45 位为 true；staged 合计 52 位）。
4. **batch-2/3 来源策略**：lead 决定 B 后新增 `prefer_ranking`：batch n≥2 先选有 2026 monthly/weekly/daily/rookie 榜源的候选（组 0），再 tag recent（组 1），最后才回退 tag permanent（组 2）；batch state 记录 `sourceGroups`/`permanentFallback`，summary 记录经典统计。
5. **验证**：两次重启均核对 batch-1 文件 SHA-256（22b9f85d…fbb911）与其 26 个媒体文件哈希不变；最终 3 批审计 `ISSUES: NONE`；修复后模拟与实跑 batch-2/3 均 24/24 为 2026 榜源、0 重合、0 fallback。

## 6. 复现与测试

- 正式命令：`python scripts/collect-round4.py --hours 2`（仓库根目录）；自动检测 Pillow 并 re-exec 到 DSH 自带 Python（系统 Python 3.15 无 Pillow）；`ROUND4_PYTHON`/`ROUND4_PROXY` 可覆盖。
- 断点：`state.json` 保存槽位/批次；已完成 batch 文件不覆盖；旧锁自动清理；计划结束若仍有批次则自动延长窗口。本任务共经历 2 次 kill+重启，均从断点续跑成功。
- 测试（临时目录 `round4-work/_dev/test1`，已删除）：quick 扫描、6 幅/3 批、断点续跑、重复运行不覆盖（batch 与媒体哈希、mtime 均不变）、多页专项（4 页 PNG p0 1159×1932 + 3 页 1200×1805，逐页哈希不同）。
- 临时开发/测试目录 `_dev` 与 `.tmp` 已清理；最终 `round4-work` 中采集器文件保留：`collector.log`、`status.json`、`state.json`、`candidates.json`、`batches/batch-{1,2,3}.json`、`ready.json`、`authors-staged.json`、`baseline-existing.json`、`alternates.json`、`collector-summary.json`、`collector-ready.json`、`collector-report.md`、`media/`。
- 采集器未修改仓库数据/UI/public；lead 的导入与 enrich-pixiv 任务独立进行。
