# PR #20 第二轮独立复审定向修订报告（r2）

- 日期：2026-12-25
- 对象：`CharlesTsang2019/erp-finance-mock`，PR #20（保持 OPEN，**本报告不构成合并授权**）
- 分支：`feat/b02-command-minimal-retrofit`（不变）；修订基线＝第二轮复审对象 HEAD `22f1d22efc30ad0eab0174b4370c840d43552a0c`
- 性质：对《PR20 第二轮独立复审报告》（裁定「有条件通过」，问题 R2-01 ～ R2-05）的最小范围定向修订；v1／v1.1 报告与全部既有证据保留不改
- 范围红线遵循：不重做 B02／B01；不动 P1-01 已过项；不重议 D-001 ～ D-006；不改模板 V1.0 与 AGENTS.md；无新增依赖；不启动 B03；不合并

## 一、修订前后问题对照

| 编号 | 复审裁定（修订前） | 本轮处理 | 修订后状态 |
| --- | --- | --- | --- |
| R2-01（P1-02） | `/review` 结束核对只重跑 `git rev-parse <分支>`，未要求刷新远端引用，本地 ref 未变可能被误判为「目标未变」 | 修订 `/review` 三处：开工记录目标 ref（默认远端分支尖）；结束核对远端目标先再次 fetch 再比对 `origin/<分支>`；报告记录实际比较 ref 名＋开始/结束 SHA，并明文禁止把「本地 ref 未变」表述为「GitHub 远端目标未变」 | **已修订**（规则文本＋ 73 项自动断言；真实会话行为验证仍留待试点，与 r1 口径一致） |
| R2-02（P1-03） | D3 实例「绑定提交 `3f2c761`」无法从 PR 原件独立核实；闸级 SHA 与最终交付 SHA 关系、末次代码变更后闸重跑缺证据；短 SHA 唯一性未证 | 不改 `/impl`；新增 `impl-sha-evidence-r2.md`：机制原文摘录＋ D3/PR #17 三轮闸绑定链引用＋本轮 Git 对象库实测（唯一解析、docs-only 白名单、合并树相等） | **已补证**（结论不降级：机制与实例关系现可从公开材料＋ Git 对象库独立复核；边界见 §四） |
| R2-03（P2） | 34/34 一致性核验绑定 `d74b55c`，报告与 README 未明示时点，易被读成「当前 HEAD 完整核验」 | 新增 r2 全量一致性核验（绑定 r2 内容提交尖）；README 新增「一致性核验时点口径」节；本报告发布登记逐笔列明核验提交与其后提交 | **已修正**（时点与范围明示，不再外推） |
| R2-04（P2） | PR 描述与证据 README 仍是 v1 旧摘要 | README 重写为 v1/v1.1/r2 全景清单；PR 描述同步更新 | **已同步** |
| R2-05（P2） | 报告称「可复现演示」，但演示脚本未随 PR 发布，第三方不能从 PR 独立重放 | 不补发脚本（不扩大范围）；README 新增「演示可复现性口径」节：已发布的是日志与判定记录，脚本保留本地 `plans/`，第三方目前不能仅凭 PR 重放 | **已修正表述** |

## 二、修改文件清单

**仓库本地（不入库，经证据公开）**：

| 文件 | 改动 |
| --- | --- |
| `.zcode/commands/review.md` | P1-02 三处：① 第 1 条开工记录改为「target_commit 与目标 ref」，未合并分支默认取远端分支尖 `git rev-parse origin/<分支>`（点名审本地独有分支才用本地 ref），目标 ref 名称与 SHA 一起入报告，后续读 diff 与结束核对都对同一目标 ref；② 第 4 条结束核对：远端目标先再次 `git fetch` 刷新远端引用再重跑 `git rev-parse origin/<分支>`，本地目标重跑本地 ref，报告记「实际比较 ref ＝…」与始末 SHA，未刷新远端引用前不得把「本地 ref 未变」表述为「GitHub 远端目标未变」；③ 报告固定格式「目标 SHA 稳定性」字段改为「实际比较 ref 名＋开始/结束 SHA」。既有 r1 规则文本（已合并范围两口径、目标变化处置等）一字未删 |
| `plans/b02-command-minimal-retrofit/r1/`（新增 5 快照）＋`self-check.sh`（追加 r2 断言段 11 项） | r1 态快照与断言扩展，v1/r1 全部既有断言保留 |

**入库（本 PR 分支）**：

| 文件 | 改动 | 对应 |
| --- | --- | --- |
| `docs/zcode-output/evidence/b02-command-retrofit/diffs/r2/review.r2.diff` | 新增：r1→r2 增量 diff（标头 `(r1)`→`(r2 定向修订)`，延续 r1 约定） | R2-01 |
| `docs/zcode-output/evidence/b02-command-retrofit/diffs/r2/{verify,impl,dispatch,survey}.r2.diff` | 新增：0 字节＝ r2 未改证明（self-check cmp 断言背书） | R2-01 |
| `docs/zcode-output/evidence/b02-command-retrofit/self-check-r2.txt` | 新增：73 项断言输出（v1 41 ＋ r1 21 重跑＋ r2 新增 11），全 PASS，exit=0 | R2-01 |
| `docs/zcode-output/evidence/b02-command-retrofit/impl-sha-evidence-r2.md` | 新增：R2-02 补证文件（机制原文摘录＋ D3 实例闸绑定链＋ Git 对象库实测） | R2-02 |
| `docs/zcode-output/evidence/b02-command-retrofit/README.md` | 重写：v1/v1.1/r2 全景清单＋演示可复现性口径＋一致性核验时点口径 | R2-03/04/05 |
| `docs/zcode-output/evidence/b02-command-retrofit/manifest-r2.txt` | 新增：证据目录 SHA256 清单（r2 时点） | R2-03 |
| `docs/zcode-output/evidence/b02-command-retrofit/publish-sha256-compare-r2.txt` | 新增：r2 发布一致性核验（内容提交推送后生成、绑定该提交尖；由紧随的登记提交补入） | R2-03 |
| `docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B02_PR20_R2_REVISION_REPORT_v1.md` | 新增：本报告 | 全部 |
| PR 描述（`gh pr edit`，不产生提交） | 更新为 v1/v1.1/r2 现状 | R2-04 |

## 三、逐项处理结果（验证等级分开标注）

### P1-02（R2-01）——已修订

- **规则文本**：`diffs/r2/review.r2.diff`（唯一实质改动文件；+3 行改写/扩展，-3 行旧文本，未删除任何 r1 既有规则条目，frontmatter 未动）。
- **自动检查**：`self-check-r2.txt` 73/73 PASS、exit=0；r2 新增 7 项文本断言覆盖「origin/<分支> ref 形态」「先刷新远端引用」「本地 ref 未变不得表述为远端未变」「记录实际比较 ref」「一致判定带实际比较 ref」「目标 ref 入报告」「同一目标 ref」，另 4 项 cmp 证明 verify/impl/dispatch/survey 与 r1 态逐字节一致（本轮未动）；v1 41 项与 r1 21 项断言全部重跑通过＝无回退（P1-01 未受影响，实测确认）。
- **模拟验证**：本轮未新增临时仓演示——复审 §3.3 明确本项为规则文本小修订（「不需要引入文件锁或机制级并发保护」），r1 期 demo2 七场景继续有效；远端刷新场景属真实远端交互，留待真实任务试点（见 §四）。
- **真实执行证据**：无（本轮未跑真实 `/review` 会话；不虚报）。

### P1-03（R2-02）——已补证，结论不降级

- 证据文件 `impl-sha-evidence-r2.md` 三层：①**规则文本**＝`/impl`【收尾】原文摘录（现行文件与 v1/r1 态 cmp 一致）；②**闸执行记录**＝ D3 交付报告/修复报告公开原文引用（含行号），呈现三轮闸绑定链：原批泄露闸绑 `3f2c761` → 修复轮 1 正式闸绑 `ba527ff`、终态分析绑 `639ed21` → 复核轮 2 闸重跑（tsc/eslint/jest 93/93/build）绑 `bb7a7a1`；③**Git 对象库核验**＝本轮实测：短 SHA `3f2c761` 唯一解析（`--disambiguate` 全库仅 1 对象）、subject 与 shortstat（31 文件 +4825/-76）与报告记载一致、`bb7a7a1→d282b75` 仅 1 个 docs 文件（D-003 白名单成立）、`eeb8b00^{tree}＝d282b75^{tree}＝5a8e96d7fcdb…`（合并树＝分支尖树）。
- 复审四项要求逐一覆盖（对照表见证据文件 §2 末段）；`/impl` 不改的结论维持，本轮交付证据足以独立复核「最终交付 SHA 与各道闸 SHA 的关系」。
- 验证等级：闸执行结果为当时落盘记录（本轮未重跑 D3 闸）；Git 关系为本轮实测。

### P2（R2-03/04/05）——已修正

- **R2-03**：r2 一致性核验（`publish-sha256-compare-r2.txt`）绑定 r2 内容提交尖（完整 SHA 见文件头注），覆盖该时点入库的全部文件；README 新增口径节明示「各 compare 文件只证明其绑定提交时点所列文件一致，不外推到其后提交」；本报告 §五发布登记逐笔列明核验提交之后的提交及改动范围（核验文件入库＋登记回填），供第三轮按 GitHub commit diff 逐笔核对。
- **R2-04**：README 重写（v1 期/ r1 期/r2 期材料全景＋ v1「36 项」勘误口径带入）；PR 描述经 `gh pr edit` 更新为现状。
- **R2-05**：README「演示可复现性口径」节明示演示脚本未随 PR 发布、第三方不能仅凭 PR 独立重放；v1.1 报告 §六标题的「可复现演示」表述以本节及本报告为准（v1.1 原文不改）。

## 四、未解决事项与证据限制（如实声明）

1. **真实任务行为验证未做**（沿 v1.1 §九口径）：P-01a/P-01b（含本轮远端引用刷新规则）在真实 `/verify`／`/review` 会话中的执行效果，留待下个真实任务试点（D-006 节奏第 ③ 步）。「远端目标在审查期间前进」场景本轮未做模拟演示，规则正确性目前由文本＋断言承载。
2. **批次完成报告原件不在公开仓**：D3 批次报告正文在本地方案目录（不入库），公开侧以交付报告/修复报告的发布记录与闸证据表＋ Git 对象库承载同一事实（`impl-sha-evidence-r2.md` §4 已声明）。
3. **一致性核验的提交尾差不可避免**：compare 文件无法覆盖包含它自身的提交；本轮以「绑定提交尖＋其后提交逐笔列明」方式收口，属结构性限制而非缺口。
4. 遗留项沿 v1.1 §九.3 不变（AGENTS.md §13 表述对齐、命令文件不入库的对外呈现、`.verify` 落盘跨机可见性、SOURCE_INDEX 登记待授权）。

## 五、发布登记

| 项 | 值 |
| --- | --- |
| 仓库／分支 | CharlesTsang2019/erp-finance-mock ／ `feat/b02-command-minimal-retrofit`（docs-only） |
| 修订基线 | `22f1d22`（第二轮复审对象 HEAD） |
| r2 内容提交 | `94aaaf3`（完整号 `94aaaf3e4cc55f92075a7aab9df5de61087019e0`；10 文件 +342/-19，本报告入库于该提交；2026-12-25 推送，泄露闸 §4.1 ＋§4.2 全绿后推送） |
| 一致性核验 | `publish-sha256-compare-r2.txt`：44/44 一致，绑定 `94aaaf3` 尖（范围＝该时点证据目录全部已入库文件除 compare 自身＋ v1/v1.1/r2 报告）；核验之后的提交＝本文件入库提交（新增 compare ＋ README 两处补行＋本节回填）以 GitHub commit diff 逐笔可查 |
| PR | PR #20（目标 `main`，OPEN 不合并；等待 ChatGPT 第三轮定向复核，合并须另行授权） |

## 六、第三轮复核建议入口

1. PR HEAD 增量 Diff：`22f1d22...HEAD`（GitHub compare 或 PR Files changed 增量段）。
2. P1-02 规则文本：`diffs/r2/review.r2.diff`。
3. P1-03 补证：`impl-sha-evidence-r2.md`（可按 §3 命令在本仓对象库独立复跑）。
4. 自动检查：`self-check-r2.txt`（73 项）；未动证明：`diffs/r2/` 四个 0 字节 diff ＋ cmp 断言。
5. 口径修正：README 末两节＋本报告 §三 P2 段。
