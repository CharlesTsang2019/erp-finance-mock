# PR #20 第四轮独立复审定向修订报告（r4）

- 日期：2026-12-26
- 对象：`CharlesTsang2019/erp-finance-mock`，PR #20（保持 OPEN，**本报告不构成合并授权**）
- 分支：`feat/b02-command-minimal-retrofit`（不变）；修订基线＝第四轮复审对象 HEAD `a847e9b842a2cb60894e3f972892dee644554b6d`
- 性质：对第四轮独立复审结论中 **P1-02 剩余问题**的最小范围定向修订；v1／v1.1／r2／r3 报告与全部既有证据原件保留不改
- 范围红线遵循：不实施 P1-04；不修改 `/impl`；不修改已通过的 P1-03、P2、P1-01；不修改 D-001～D-006；不启动 B03；不扩大 B02；不合并
- 状态：DRAFT，等待下一轮独立复审；**本报告不自行宣布验收通过**

## 一、修订前后问题对照

| 编号 | 复审意见（修订前） | 本轮处理 | 修订后状态 |
| --- | --- | --- | --- |
| P1-02（剩余问题） | `/review` 读 diff 前只执行 `git rev-parse`，读的是本地跟踪引用，没有刷新远端引用——远端已变化而本地跟踪引用过旧时会假通过；diff 左端 `origin/main` 是可能变化的动态 ref | 第 2 条改为「先刷新远端引用、再比对开始 SHA，查询失败失败关闭」；第 1 条开工记录开始基点 SHA，diff 两端改用固定提交号；第 4 条结束核对机制保留 | **已修订**（规则文本＋122 项自动断言＋四场景临时仓演示；真实会话行为仍待试点） |

## 二、P1-02：读 diff 前刷新远端引用＋diff 两端固定提交

### 2.1 复审六项要求的落点

| # | 复审要求 | 条款 | 修订前（r3） | 修订后（r4） |
| --- | --- | --- | --- | --- |
| 1 | 读 diff 前先 `git fetch origin` 或直接查询远端当前 SHA，再与开工记录的完整 START_SHA 比较 | 第 2 条 | 只「重跑 `git rev-parse <目标 ref>`」——读到的是本地跟踪引用，开工 fetch 之后别处推送不会让它变 | 先 `git fetch origin`（或 `git ls-remote origin refs/heads/<分支>` 直接问远端），随后重跑 `git rev-parse <目标 ref>`，须等于开始 SHA |
| 2 | 远端 SHA 与 START_SHA 不一致须在读取 diff 前停止；查询失败须失败关闭 | 第 2 条 | 只有「不等即停」，没有失败分支 | 「不等＝不读 diff、停下问用户」保留；**新增**失败分支：刷新或查询失败（命令报错、退出码非 0、取不到 SHA）＝远端查询失败，失败关闭——在读取 diff 前停下问用户、报告记「远端查询失败」，不得拿本地旧引用顶替核对、不得继续读 diff |
| 3 | 固定 diff 的 base 与 head：开工记录 START_BASE_SHA 与 START_SHA，实际 diff 用固定提交 | 第 1、2、3 条 | 只记开始 SHA；`git diff origin/main...<开始 SHA>`，左端是 `origin/main` 现值的动态 merge-base | 开工记录开始基点 SHA（START_BASE_SHA：未合并分支＝此刻 `git merge-base origin/main <开始 SHA>` 的取值，已合并范围＝起提交号）；`git diff <开始基点 SHA>..<开始 SHA>`，两端都是完整提交号；类型检查基点取开工记录的开始基点 SHA |
| 4 | 保留结束前再次刷新远端并比较 END_SHA 的机制 | 第 4 条 | 再次 fetch 后 `git rev-parse origin/<分支>` 比对开工 SHA | **机制未动**；只把比对所得命名为结束 SHA（END_SHA） |
| 5 | 同步修订规则、测试断言、临时仓演示，三者一致 | 证据 | r3 断言与 r3 演示 | `self-check.sh`（r3 段 4 项被取代＋r4 段 31 项）、`demo-r4.sh` 四场景、`diffs/r4/`、判定记录 |
| 6 | 增加四个演示场景 | 证据 | r3 演示三场景（本地落后／本地领先／远端前进） | `demo4/`：A 远端未变化／B 远端已变化但本地跟踪引用过旧／C 审查期间远端变化／D 远端查询失败 |

### 2.2 修订后条文

第 1 条新增（开工记录）：

> 同一次开工还记录开始基点 SHA（START_BASE_SHA，取完整号）：未合并分支＝此刻 `git merge-base origin/main <开始 SHA>` 的取值，已合并范围＝起提交号。开始基点 SHA 与开始 SHA 是本次审查 diff 的两个固定端点，一并写进报告；此后取 diff 两端一律用这两个提交号，不用可能变化的 ref 现值重算。

第 2 条全文：

> 2. 读 diff 前先做目标绑定核对（P-01b，未合并分支目标）：开始记录的目标、实际读的 diff、结束核对，三者必须是同一个提交。先刷新远端引用、再比对——只重跑 `git rev-parse` 读到的是本地跟踪引用，开工 fetch 之后别处推了新提交它不会自己变，旧引用恰好等于开始 SHA 时会假通过。远端分支目标先 `git fetch origin`（或 `git ls-remote origin refs/heads/<分支>` 直接问远端取该分支当前 SHA），随后重跑 `git rev-parse <目标 ref>`（第 1 条记录的 ref 名；用 ls-remote 时取其输出首列），须等于开始 SHA。不等＝目标在开工后已变，不读 diff，按第 4 条「目标变了」处置（停下问用户，不自行改记新 SHA）。刷新或查询失败（命令报错、退出码非 0、取不到 SHA）＝远端查询失败，同样失败关闭：在读取 diff 前停下问用户、报告记「远端查询失败」，不得拿本地旧引用顶替核对、不得继续读 diff。本地分支目标（无远端对应或用户点名审本地分支）没有远端引用可刷新，只重跑 `git rev-parse <目标 ref>`。核对相等才读 diff（未合并分支 `git diff <开始基点 SHA>..<开始 SHA>`，两端一律写开工记录的完整提交号、不写 ref 名——左端不写 `origin/main`、右端不写本地分支名：ref 会动而提交号不会，分支名可能落后或领先远端目标，读到的就不是开始记录的那两个提交之间的 diff；已合并范围 `git diff <起>..<止> -- <方案改动清单内的文件>`，两端都是显式提交号、无需绑定核对），逐条核：

其余三处：

| 位置 | 改动 |
| --- | --- |
| 第 1 条定义处 | 「下称开始 SHA」→「下称开始 SHA、记作 START_SHA」 |
| 第 3 条类型检查基点 | 「未合并分支取 `git merge-base origin/main <开始 SHA>`」→「未合并分支取开工记录的开始基点 SHA——即开工时 `git merge-base origin/main <开始 SHA>` 的取值，不随 origin/main 后续前进重算」 |
| 第 4 条结束核对 | 「比对开工 SHA」→「得结束 SHA（END_SHA），须等于开始 SHA」；其余一字未动（断言背书，见 §2.5） |
| 第 4 条报告格式 | 「目标 SHA 稳定性」字段补记「diff 两端＝开始基点 SHA→开始 SHA」 |

### 2.3 范围说明：改动面 5 行，含两处复审未点名的同类改动

改动面＝第 8／9／16／19／20 行共 5 行，其余 23 行与 r3 态逐字节一致，行数不变（断言背书）。复审点名的是第 2 条（第 9 行）；第 1 条（第 8 行）记录 START_BASE_SHA 与第 4 条（第 19 行）保留结束机制是复审明确要求的。另有 **两处复审未逐字点名的改动**，如实说明：

| 位置 | 改动 | 为什么一并改 |
| --- | --- | --- |
| 第 3 条类型检查基点（第 16 行） | 动态 merge-base → 开工记录的开始基点 SHA | diff 左端换成固定提交后，类型检查基点必须与它是同一个提交，否则「实际 diff 对象」与「基点」又成了两个来源（沿 r3 报告 §2.3 的同一理由）。只是引用换成开工记录的那个提交号，**没有加任何 HEAD 绑定**——那是 P1-04，本轮未做 |
| 报告格式「目标 SHA 稳定性」字段（第 20 行） | 补记 diff 两端提交号 | 开工记录的 START_BASE_SHA 要落到报告里，否则事后无法按报告原样重放已审 diff |

两处都是单点改动，不新增机制；如复审认为超出本轮授权范围，可以单独回退，不影响第 2 条的刷新与失败关闭。

### 2.4 为什么 diff 两端都写完整提交号

三点写法 `git diff origin/main...<开始 SHA>` 的左端是 `origin/main` 现值与开始 SHA 的动态 merge-base。在开工时点它与固定两端写法等价（演示实测两种写法摘要相同）；但分支合入主干之后，同一条命令读到的是空 diff（演示补充对照实测 0 行），开工时读到的内容无法按原命令重放。两端写完整提交号后，报告里的两个 SHA 就是 diff 的充分描述。

### 2.5 实际执行的自动检查（本轮新生成）

- **规则文本断言**：`self-check-r4.txt`，**122/122 PASS、exit=0**。构成＝v1 41 项＋r1 21 项＋r2 11 项＋r3 22 项中仍有效的 18 项＋r4 新增 31 项。r4 新增 31 项＝23 项 `/review` 文本断言＋2 项 `<分支>` 计数与合法用法＋2 项结构断言（第 4 条除 END_SHA 命名外与 r3 态逐字节一致；改动面仅第 8/9/16/19/20 行且行数不变）＋4 项 cmp。新增断言含两条「必须 0 次」：`git diff origin/main...<开始 SHA>` 与任何 `origin/main...` 不得再出现。
- **r3 段有 4 项断言被本轮取代**，如实列出，不是悄悄删掉：

| 被取代的 r3 断言 | 为什么不再成立 | 接替断言（r4 段） |
| --- | --- | --- |
| 「diff 右端写开始 SHA」＝命中 `git diff origin/main...<开始 SHA>` | r4 起该三点写法须为 0 次 | 「不再用三点写法读未合并分支 diff」＝0 次＋「diff 两端写固定提交号」 |
| 「`<分支>` 全文仅余 4 处」 | 第 2 条新增 `git ls-remote origin refs/heads/<分支>`，现为 5 处 | 「`<分支>` 全文恰 5 处」 |
| 「`<分支>` 4 处全为合法用法」 | 合法用法增列 `refs/heads/<分支>` | 「5 处全为合法用法」 |
| 「改动面仅第 8/9/16 行、其余与 r2 态一致」 | r4 改动面是相对 r3 态的 5 行 | 「改动面仅第 8/9/16/19/20 行、其余与 r3 态一致、行数不变」 |

- **反向验证**：`self-check-r4-reverse.txt`——同一套断言指向改动前的 r3 态快照，r4 段 27 项文本与结构断言中 26 项 FAIL、退出码 1，证明断言不是恒真、能抓到旧写法。如实说明一项例外：「`<分支>` 全为合法用法」对 r3 态同样成立（r3 的 4 处本就是合法用法），这一项对 r3→r4 不具区分力，它的作用是拦住将来可能出现的裸分支写法。
- **未动证明**：`diffs/r4/{verify,impl,dispatch,survey}.r4.diff` 四个 0 字节文件＋cmp 断言（四条命令文件与 r3 态逐字节一致）。`diffs/r4/review.r4.diff` 为单 hunk、+5／−5、frontmatter 未进 diff；把它打到 r3 态副本上可逐字节还原出现文件（本轮实测）。
- `/impl`、`/verify`、`/dispatch`、`/survey` 本轮一字未改（cmp 断言）。

### 2.6 临时仓演示：四个场景

`demo4/run-log-r4.txt`（「`$` 命令 → 输出」实录，stderr 已并入）＋`demo4/r-5-remote-refresh.md`（判定记录）。每个场景一套独立的临时远端仓与两个克隆：`other`＝别处的推送者，`review`＝审查所在仓。两种写法只有在核对通过后才写「已读 diff」标记，标记有无即是否读了 diff 的客观记录。

| 场景 | 远端实际 | 本地跟踪引用（核对前） | 修订前（r3 写法） | 修订后（r4 写法） |
| --- | --- | --- | --- | --- |
| A 远端未变化 | ＝START | ＝START | 相等 → 读 diff | fetch 成功；相等 → 读 diff；结束核对一致 |
| B 远端已变化、本地跟踪引用仍旧 | X1，≠START | ＝START（过旧） | 相等 → 读 diff——**假通过** | fetch 有更新行；读到 X1≠START → 不读 diff，停下问用户 |
| C 审查期间远端变化 | 读 diff 前＝START；之后 X1 | ＝START | 相等 → 读 diff | 相等 → 读 diff；此后远端前进，结束核对判「目标变了」 |
| D 远端查询失败 | 查询失败（退出码 128） | ＝START | 相等 → 读 diff——**假通过** | fetch 退出码 128 → 失败关闭，不读 diff |

**场景 B 是复审点名要求的证明**：`git ls-remote` 读到远端已是 X1、本地 `origin/feat/x` 仍是 START_SHA 时，r3 写法只重跑 `git rev-parse` 得到「相等」并读了 diff；r4 写法先 `git fetch origin`（日志有更新行 `9cddcba..30bcc3e feat/x -> origin/feat/x`），再比对得到「不等」，在读取 diff 前停止。

场景 D 中本地跟踪引用恰好等于 START_SHA——失败后若退回本地引用核对会得到「相等」；r4 规则要求失败关闭。恢复远端地址后的对照显示该场景远端实际未变，停止只因为查询失败。

演示可复现：提交时间戳为固定占位值，同机连续两次运行（抹去临时目录名与生成时间后）逐字节一致。

### 2.7 证据边界

- **真实执行证据：无。** 本轮未跑真实 `/review` 会话；四场景验证的是规则里命令在临时仓的机械行为，规则在真实任务里是否被遵循，留待试点。
- `git fetch origin` 形式的失败关闭靠规则明文要求（失败即停、不得退回本地引用），没有机械强制，依赖执行者留意退出码；`git ls-remote` 形式不读本地引用，失败时没有旧值可退回。两种形式演示结果一致。
- `/review` 的闸仍跑在工作树上，本轮没有给闸加「HEAD＝开始 SHA」的核对（P1-04，未做），见 §四.1。

### 2.8 被 r4 取代的 r3 表述

r3 报告与 r3 演示原件按历史版保留不改，以下表述以本报告为准：

- r3 报告 §二.1 末段「远端目标在任何一步发生变化都会被判为『目标变化』」——对读 diff 前这一步不成立：r3 条文在该处只查本地跟踪引用。
- r3 演示 `demo3/r-4-target-binding.md` 场景 C 的结论「绑定核对判目标变化」——该演示在核对前先执行了 `git fetch`，与 r3 条文不一致（条文没有刷新步骤）。按条文原样执行不会判出变化，本轮场景 B 实测如此。

## 三、范围红线核对

| 红线 | 本轮情况 | 依据 |
| --- | --- | --- |
| 不实施 P1-04 | 未做：闸的前置确认仍只有「工作树在本批分支上」；第 3 条只是把基点引用换成开工记录的提交号，没有加 HEAD 绑定 | `diffs/r4/review.r4.diff` |
| 不修改 `/impl` | 未改 | `diffs/r4/impl.r4.diff` 0 字节＋cmp |
| 不修改已通过的 P1-01、P1-03、P2 | `/verify` 未改；`impl-sha-evidence-r2/r3.md` 与各 compare 文件原件未改 | `diffs/r4/verify.r4.diff` 0 字节＋cmp |
| 不修改 D-001～D-006、不启动 B03、不扩大 B02 | 未涉及；无新增依赖、无第六条命令 | self-check「命令数量＝5」 |
| `/dispatch`、`/survey` | 未改 | `diffs/r4/{dispatch,survey}.r4.diff` 0 字节＋cmp |
| 历史报告与证据 | v1／v1.1／r2／r3 报告、`demo/`、`demo2/`、`demo3/`、`self-check.txt`～`-r3.txt`、`diffs/`（r4 以前）、各 compare 与 manifest 原件未改 | 增量 Diff 只含新增文件与证据 README |

## 四、未解决事项与证据限制（如实声明）

1. **P1-04 未做**：`/review` 的闸没有绑定开始 SHA，闸跑在工作树上。按复审结论留待单独处理。
2. **真实任务行为验证未做**（沿 r3 §五口径）：含本轮新增的刷新、失败关闭与固定两端 diff 的真实会话场景。
3. **fetch 形式的失败关闭没有机械强制**（§2.7）。
4. 一致性核验的提交尾差不可避免（沿 r2 §四.3）：compare 文件无法覆盖包含它自身的提交。
5. 遗留项沿 r3 §五不变。

## 五、修改文件清单

**仓库本地（不入库，经证据公开）**：

| 文件 | 改动 |
| --- | --- |
| `.zcode/commands/review.md` | 5 行：第 1 条（记作 START_SHA＋记录 START_BASE_SHA）、第 2 条（先刷新再比对＋失败关闭＋diff 两端固定提交号）、第 3 条（基点取开工记录的开始基点 SHA）、第 4 条（END_SHA 命名；报告格式补记 diff 两端） |
| `plans/b02-command-minimal-retrofit/r3/`（新增 5 份快照）＋`self-check.sh`＋`demo-r4.sh`＋`publish-compare-r4.sh` | r3 态留底、断言扩展（r3 段 4 项标记被取代＋r4 段 31 项＋可指定被检目录）、四场景演示脚本、发布一致性核验脚本 |

**入库（本 PR 分支）**：

| 文件 | 内容 | 对应 |
| --- | --- | --- |
| `docs/zcode-output/evidence/b02-command-retrofit/diffs/r4/review.r4.diff` | 新增：r3→r4 增量 diff（+5／−5，单 hunk，frontmatter 未进 diff） | P1-02 |
| `docs/zcode-output/evidence/b02-command-retrofit/diffs/r4/{verify,impl,dispatch,survey}.r4.diff` | 新增：0 字节＝r4 未改证明 | P1-02 |
| `docs/zcode-output/evidence/b02-command-retrofit/self-check-r4.txt` | 新增：122 项断言输出，全 PASS，exit=0 | P1-02 |
| `docs/zcode-output/evidence/b02-command-retrofit/self-check-r4-reverse.txt` | 新增：同一套断言指向 r3 态快照的输出，r4 段 26 项 FAIL，exit=1 | P1-02 |
| `docs/zcode-output/evidence/b02-command-retrofit/demo4/run-log-r4.txt`、`demo4/r-5-remote-refresh.md` | 新增：四场景临时仓演示实录与判定记录 | P1-02 |
| `docs/zcode-output/evidence/b02-command-retrofit/README.md` | 修订：r4 条目；demo4 与 r4 核验的口径说明 | P1-02 |
| `docs/zcode-output/evidence/b02-command-retrofit/publish-blob-id-compare-r4.txt` | 新增：r4 发布一致性核验（Git blob 对象 ID 比对，66/66 一致；由紧随的登记提交补入） | 发布登记 |
| `docs/zcode-output/reports/20261226_INFRA_WORKFLOW_STAGE3_B02_PR20_R4_REVISION_REPORT_v1.md` | 新增：本报告 | 全部 |
| PR 描述（不产生提交） | 同步为 r4 现状 | 发布登记 |

## 六、发布登记

| 项 | 值 |
| --- | --- |
| 仓库／分支 | CharlesTsang2019/erp-finance-mock ／ `feat/b02-command-minimal-retrofit`（docs-only） |
| 修订基线 | `a847e9b842a2cb60894e3f972892dee644554b6d`（第四轮复审对象 HEAD） |
| r4 内容提交 | `b244841`（完整号 `b244841f9b3050abd68d7d3a54e366ac44b40984`；11 文件 +828/−3，本报告入库于该提交；2026-12-26 泄露闸通过后推送，远端分支尖回读一致） |
| 泄露闸 | §4.1 四条 grep 与全历史扫描在既有文件（lockfile 与两份既有报告）有已登记误报命中，本轮新增文件 0 命中，边界 lint 0 行；§4.2 tree／history／dist 三项均 exit 0、未登记命中 0（dist 扫描前 `pnpm build` exit 0） |
| 一致性核验 | `publish-blob-id-compare-r4.txt`：Git blob 对象 ID 比对，66/66 一致，绑定 `b244841`（范围＝该时点证据目录全部已入库文件＋v1/v1.1/r2/r3/r4 报告）；核验之后的提交＝登记提交（新增该核验记录＋README 回填＋本节回填），不在核验覆盖内，以 GitHub commit diff 逐笔可查 |
| PR | PR #20（目标 `main`，OPEN 不合并；等待下一轮独立复审，合并须另行授权） |

## 七、下一轮复核建议入口

1. PR HEAD 增量 Diff：`a847e9b...HEAD`（GitHub compare）。
2. P1-02：`diffs/r4/review.r4.diff`＋本报告 §二＋`demo4/` 两份文件。
3. 自动检查：`self-check-r4.txt`（122 项）；反向验证 `self-check-r4-reverse.txt`（r4 段 26 项 FAIL）；未动证明：`diffs/r4/` 四个 0 字节 diff＋cmp 断言。
4. 未做事项：P1-04（本报告 §四.1）。
