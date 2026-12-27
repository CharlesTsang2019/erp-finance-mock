# ZCode 工作流阶段三 B03：PR #22 两项 P1 定向修订报告 v1

| 项 | 值 |
|---|---|
| 版本 | v1（DRAFT，待 ChatGPT 下一轮独立复审） |
| 日期 | 2026-12-27 |
| 任务 | `b03-pilot-wiring` 批次 B01 返工：修复 PR #22 独立审查提出的两项 P1，补反向测试并回归 |
| 修订依据 | 《ERP Finance Mock — PR #22 两项 P1 问题定向修订说明》（用户 2026-12-27 提供，下称「修订说明」） |
| 类型 | 修订报告＋测试报告（docs-only） |
| 分支 | `feat/b03-pilot-wiring`；修订前分支尖 `1bd5cef`（即 PR #22 当时的头，实施完成提交 `ee9b9d3`）；基线 `main` 提交 `8f2ebc9` |
| 状态 | 随分支推送到 PR #22（保持 OPEN，**不合并**）；本报告不宣布验收通过，等独立复审 |

## 1. 结论

1. **P1-01 已修**：`check-git` 的当前目标只认调用者显式传入的 `--ref`，缺它直接报错退出，不再回退到 `implementation_head`／`merge_commit`。证据是否有效改为先看血缘（证据提交在不在当前目标的历史内、是不是针对当前实施版本），再看内容差异。`/dispatch` 条文同步为「先取被验分支真实 HEAD，再把 SHA 显式传给 `--ref`」。
2. **P1-02 已修**：纯文档白名单只认 `*.md` 文件，删除 `plans/`、`docs/` 整目录放行。混合差异里只要有一个非白名单文件，整体就不判 WHITELIST。
3. **测试**：T01～T19 全部通过；连同补充与对照用例共 **28/28**。原有套件回归：state.yaml 生命周期测试 **55/55**（原 53 条全过，新增 2 条缺 `--ref` 反向用例），命令文本自检 **35/35**。同一套测试跑修订前的工具：反向 **0/28**、生命周期 **53/55**，说明用例确实能拦下旧行为。
4. **决策登记**：D-007、D-008 批准；D-009 认可为历史例外（`APPROVED_EXCEPTION`）；另登记 D-010（白名单收紧）。原提出记录未改写。
5. **未做与限制**：`/verify`、`/review` 条文里的白名单括注仍是旧口径，本轮未动，列为待裁定项（§10 第 1 条）；真实任务闭环仍未跑；测试通过不等于闭环通过；PR #22 的 SonarCloud 质量门禁在修订前就已失败，本轮未处理（§9）。

## 2. 修订前核对到的真实状态

按修订说明 §7 先核对，不沿用旧报告。

| 项 | 实测 |
|---|---|
| 分支 | `feat/b03-pilot-wiring`，工作树干净 |
| HEAD | `1bd5cef14bc468364b9b26e02f1ded8f1f26c5cb`，与 `origin/feat/b03-pilot-wiring` 相差 0／0 |
| 与 `main` 的关系 | `origin/main`＝`8f2ebc9`，未前进，是本分支的合并基点 |
| PR #22 | OPEN，`MERGEABLE`，头提交 `1bd5cef`，共 2 个提交（`ee9b9d3`、`1bd5cef`），0 条 review、1 条评论 |
| PR #22 检查 | SonarCloud 质量门禁**失败**（见 §9） |

## 3. P1-01：`check-git` 当前目标 SHA 判断

### 3.1 问题

修订前：`const target = g.merge_commit || tip || g.implementation_head;`。有三种情形会把历史记录里的提交号当成当前目标：没传 `--ref` 时退回 `implementation_head`；登记了 `merge_commit` 后，即使传了更新的 `--ref` 也被 `merge_commit` 顶替；`--ref` 取不到提交号时同样退回。三种情形下，针对旧版本的验证或审查都可能被判成 CURRENT。

### 3.2 改法

- **当前目标必须由调用者提供**。`--ref` 成为 `check-git` 的必填项；缺它直接报错（退出码 2），提示要传被验分支当前 HEAD 的提交号或分支名，不给任何证据结论。接口不变：`--ref` 仍接受提交号或分支名，参数顺序照旧。
- **输出可对账**。新增 `TARGET` 行（当前目标 SHA）、每批一行 `BATCH`（状态与四个提交号）、每份证据一行 `EVIDENCE … <结论>（理由）`、末尾一行 `EVIDENCE_SUMMARY`（四种结论各几份）。
- **证据必须属于当前目标的有效历史，并针对当前实施版本**。单份证据按下面的顺序判定，命中即停：

| 顺序 | 条件 | 结论 |
|---|---|---|
| 1 | 证据提交不在当前目标的历史内 | STALE（写明证据提交与当前目标） |
| 2 | 未登记 `implementation_head` | UNKNOWN（无法确认证据针对哪一版实施） |
| 3 | `implementation_head` 不在当前目标的历史内 | UNKNOWN，同时记为核对不符（退出码 1） |
| 4 | 证据提交早于／不含 `implementation_head` | STALE（不是针对当前实施版本） |
| 5 | 证据提交＝当前目标，或两者树相同 | CURRENT |
| 6 | 与当前目标只差 `*.md` 文件 | WHITELIST（沿用须用户批准并留痕） |
| 7 | 其余 | STALE（列出非白名单文件） |

- `merge_commit` 只用来核对合并事实（在不在 `origin/main` 的历史内），不参与证据时效的判定。
- **保守判断**：现有数据结构分不清「先做了验证、之后才把一个纯文档提交补记为实施完成提交」与「证据早于实施」，所以第 4 条一律按 STALE，不给 WHITELIST（T08 补充用例覆盖）。同样，`--ref` 取不到提交号时所有证据只给 UNKNOWN。

### 3.3 状态语义与退出码（未改）

CURRENT／WHITELIST／STALE／UNKNOWN 的含义沿用修订说明 §2.3；WHITELIST 不是自动通过。退出码保持原口径：0＝结构与提交号核对通过，1＝核对有不符，2＝用法或解析错误。**STALE／WHITELIST／UNKNOWN 不改变退出码**，调用方必须读 `EVIDENCE` 行，不能只看退出码（§10 第 4 条）。

### 3.4 `/dispatch` 同步

- 第 8 条：写明当前目标必须现取现传——工作树在被验分支上时用 `git -C <仓库根> rev-parse HEAD`，不在时取该分支的 ref（在途批次取 `source_branch`，已合并批次取 fetch 后的 `origin/main`），把得到的 SHA 显式传给 `--ref`；脚本不回退、缺 `--ref` 直接报错；检查目标 SHA、各批四个提交号、`EVIDENCE` 结论与理由都要写进调度汇报；WHITELIST 须用户批准，STALE／UNKNOWN 按原处置。
- 第 12 条：白名单括注同步收紧（见 §4）。
- `/impl`「state.yaml 运行机制」节的两行同步：补记上批的时效判定加 `--ref` 必传与 UNKNOWN 的处置；写入后的对账注明 `--ref` 传当前 HEAD。

## 4. P1-02：纯文档白名单收紧

### 4.1 问题

修订前 `DOC_WHITELIST` 把 `plans/`、`docs/` 开头的路径一律放行。这两个目录里也有 `.js`、`.sh`、`.json`、`.yaml` 等会影响运行与验证的文件——PR #22 自己的证据目录里就有脚本和测试。

### 4.2 改法

`const DOC_WHITELIST = (p) => /\.md$/i.test(p);`——只认 Markdown 文件本身，不按目录放行。未新增任何文件路径白名单；将来确有需要时走明确路径白名单并单独决策（登记为 D-010）。

### 4.3 对 PR #22 自己的影响（如实记录）

按新口径核对 PR #22 修订前的 15 个差异文件：白名单内 2 个（都是 `.md`），白名单外 13 个（`.diff`、`.txt`、`.js`、`.py`、`.sh`、`.snapshot`）。整份 PR 的差异不属于纯文档差异。另外，实施完成提交 `ee9b9d3` 到分支尖 `1bd5cef` 多出的两份记录文件（`state-write.txt`、`state.yaml.snapshot`）在旧口径下算「只差文档」，新口径下判 **STALE**；上一轮交接里「只差 docs 下两份记录文件」的说法对这两份文件不再构成沿用理由。日志见 `p1-revision/pr22-whitelist-check.txt`。

## 5. 修改文件清单

| 文件 | 改动 | 入库 |
|---|---|---|
| 校验脚本 `fm-state.js`（本地工具目录，正本） | 用法说明、白名单表达式、`check-git` 整段重写（新增 `evidenceState`） | 副本入证据目录 `scripts/fm-state.js` |
| `/dispatch`（本地命令） | 第 8、12 两行逐行改写 | 否（diff 公开：`p1-revision/diffs/dispatch.p1.diff`） |
| `/impl`（本地命令） | 「state.yaml 运行机制」节两行逐行改写 | 否（diff 公开：`p1-revision/diffs/impl.p1.diff`） |
| 本地规则文件 §9 | 校验脚本条目一行：`--ref` 改为必填并注明白名单口径 | 否（本地） |
| `tests/state-lifecycle-test.sh` | 5 处 `check-git` 调用补 `--ref`；新增「缺 `--ref` 退出 2」反向用例与「不得给出证据结论」断言 | 是 |
| `tests/self-check.sh` | 基线由「对上一轮只增不改」改为「对修订前只动证据时效句」；断言相应重写 | 是 |
| `tests/p1-regression-test.sh` | 新增：T01～T19 及补充、对照用例 | 是 |
| `tests/state-write-check.sh` | 新增：state.yaml 写入后的统一核对 | 是 |
| `p1-revision/`（证据目录） | 新增：测试日志、命令 diff、工具 diff、白名单与 SHA 核对记录、泄露闸记录 | 是 |
| 证据目录 `README.md` | 追加本轮索引，标明哪些记录属于修订前 | 是 |
| 本报告 | 新增；原报告 v1 保留不动 | 是 |
| 任务资料（本地，不入库） | `decisions.md`、`task-contract.md`、`batch-plan.md`、`state.yaml`、`handoff.md`、测试正本、修订前快照 | 否 |

未改动：`/survey`、`/verify`、`/review`（三者与修订前逐字节一致，自检有断言）、模板九文件、业务代码、共享前缀、宿主契约文件、泄露闸登记文件。

过程说明：本轮中途曾把 `/verify`、`/review` 的白名单括注也一并改了，随后发现任务契约 AC-004 要求二者与改前逐字节一致、修订说明点名的同步对象只有 `/dispatch`，于是在提交前原样还原，未进入任何提交。

## 6. 关键代码差异

完整 diff 见 `p1-revision/fm-state.p1.diff`（66 个增删行）。要点：

```js
// 修订前
const DOC_WHITELIST = (p) => p.endsWith('.md') || p.startsWith('plans/') || p.startsWith('docs/');
const target = g.merge_commit || tip || g.implementation_head;   // tip 未取到时回退

// 修订后
const DOC_WHITELIST = (p) => /\.md$/i.test(p);
if (!ref) fail('check-git 缺当前目标：请传 --ref <被验分支当前 HEAD 的提交号或分支名>…');
const target = r.status === 0 && SHA_RE.test(r.out) ? r.out : null;   // 只来自 --ref；取不到即 null
```

证据时效的判定从 `checkGit` 里拆成独立的 `evidenceState`（顺序见 §3.2），`checkGit` 负责解析目标、逐批核对提交号与合并事实、汇总结论。

## 7. 测试

### 7.1 环境

Node v22.23.1；git 2.47.3；被测工具＝证据目录里的入库副本 `scripts/fm-state.js`（sha256 `2dc32bff2e2afb354ab6c60648768a3e078a66107b72f08e23d416011fa70f02`，与本地正本逐字节一致）。测试全部从入库副本直接运行，命令里的路径都是仓库相对路径，检出本分支即可复跑。

### 7.2 命令

```bash
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/state-lifecycle-test.sh
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/p1-regression-test.sh
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/self-check.sh <改前快照目录> <仓库根> <diff 输出目录> p1
```

自检的改前快照目录与红线模式文件是本地文件，不入库。

### 7.3 T01～T19（新增反向测试）

每条都从 `check-git` 端到端跑：临时 git 仓库＋合成 state.yaml，同时断言退出码、必须出现的状态行与汇总行、不得出现的结论。日志 `p1-revision/p1-regression-test.txt`，每条 PASS 下面印着实际的状态行。

| 编号 | 场景 | 预期 | 实测 |
|---|---|---|---|
| T01 | 缺 `--ref` | 报错或 UNKNOWN，不得 CURRENT | 退出 2，提示要当前 HEAD，无任何结论行 |
| T02 | 实施 A，验证与审查针对 A，HEAD＝A | CURRENT | CURRENT×2 |
| T03 | 实施后又产生代码提交 B，证据仍针对 A，HEAD＝B | STALE | STALE×2（`src.js`） |
| T04 | 实施、验证、审查均针对 B，HEAD＝B | CURRENT | CURRENT×2 |
| T05 | 登记了合并提交，其后又有新代码提交，HEAD＝新提交 | 不得因合并提交而 CURRENT | STALE×2（两种登记写法都测） |
| T06 | 验证证据提交不在目标历史内 | STALE 或 UNKNOWN | STALE，写明「不在当前目标的历史内」 |
| T07 | 审查证据提交不在目标历史内 | STALE 或 UNKNOWN | STALE，写明原因 |
| T08 | 实施提交不在目标历史内 | STALE 或 UNKNOWN | UNKNOWN，核对不符退出 1 |
| T09 | `README.md` | 允许 | WHITELIST（注明须用户批准） |
| T10 | `plans/example.md` | 允许 | WHITELIST |
| T11 | `docs/example.md` | 允许 | WHITELIST |
| T12 | `docs/example.js` | 不允许 | STALE |
| T13 | `docs/example.sh` | 不允许 | STALE |
| T14 | `docs/example.json` | 不允许 | STALE |
| T15 | `docs/example.yaml` | 不允许 | STALE |
| T16 | `plans/example.js` | 不允许 | STALE |
| T17 | `plans/example.sh` | 不允许 | STALE |
| T18 | `plans/example.yaml` | 不允许 | STALE |
| T19 | `README.md`＋`docs/check.js` 混合差异 | 整体不允许 WHITELIST | STALE×2，点名 `docs/check.js` |

表外另有 9 条补充与对照用例，一并通过：已登记合并提交但缺 `--ref`；T05 的第二种写法与对照（目标换成合并提交本身则 CURRENT）；`--ref` 取不到提交号时全部 UNKNOWN；证据早于实施提交时即便只差一个 `.md` 也判 STALE；`.yml` 扩展名不允许；多个 `.md`＋一个 `.sh` 整体不允许；两个 `.md` 的多文件差异允许；证据在实施之后、其后只多 `.md` 时 WHITELIST。

合计 **28/28**，失败 0。

### 7.4 原有测试回归

| 测试 | 数量 | 通过 | 失败 | 日志 |
|---|---|---|---|---|
| state.yaml 生命周期测试 | 55 | 55 | 0 | `p1-revision/lifecycle-test.txt` |
| T01～T19 及补充用例 | 28 | 28 | 0 | `p1-revision/p1-regression-test.txt` |
| 五命令文本自检 | 35 | 35 | 0 | `p1-revision/self-check.txt` |

自检 35 条覆盖：命令数量仍为 5；`/survey`、`/verify`、`/review` 与修订前逐字节一致（diff 为 0 字节）；`/impl`、`/dispatch` 新增行数＝删除行数、被改的旧行全部含证据时效关键词（另有一条反例证明不含关键词的改写会被判越界）；五份 frontmatter 未动；B02 六句护栏原样；条文关键词齐；本地规则文件 §1～8 逐行一致、改动只在 §9；工具语法检查；命令 diff 与工具副本不含内部标识。

### 7.5 用例对修订前工具的检出力

同一套修订后的测试，改跑修订前的工具副本（`1bd5cef` 的入库版本）：反向 **0/28**，生命周期 **53/55**。日志 `p1-revision/tests-on-pre-revision-tool.txt` 里能看到旧行为：缺 `--ref` 时退出 0 并给出 CURRENT；登记了合并提交时证据被判 CURRENT；`docs/example.js`、`.sh`、`.json`、`.yaml` 都被判 WHITELIST。

### 7.6 PR #22 当前差异文件白名单检查

见 §4.3；日志 `p1-revision/pr22-whitelist-check.txt`。做法：差异文件逐个用工具里 `DOC_WHITELIST` 的同一行表达式归类（直接从工具源码取那一行求值）；再用修订后的 `check-git` 以分支尖为 `--ref` 端到端判定。

### 7.7 Git SHA 绑定检查

对本任务真实的 state.yaml 跑修订后的 `check-git`：`--ref HEAD`、`--ref feat/b03-pilot-wiring` 均得 `TARGET`＝`1bd5cef`，实施完成提交 `ee9b9d3` 在其历史内，已登记的审查证据对 `1bd5cef` 判 CURRENT；缺 `--ref` 时退出 2。日志 `p1-revision/sha-binding-check.txt`（分支尖前进后补记第二档）。

### 7.8 泄露闸

推送前跑原始四条 grep、全历史与作者身份核对、边界 lint，以及结构化扫描的 tree／history／dist 三模式；结果与退出码见 `p1-revision/leak-gate.txt`。

### 7.9 未执行项及原因

| 项 | 原因 |
|---|---|
| `pnpm tsc`、`pnpm jest`、`pnpm build` | 本轮没有改 `apps/web` 下任何文件，类型基线与单测不受影响；dist 扫描沿用现有构建产物 |
| 页面验证 | 纯文档＋工具批次，没有页面 |
| 真实任务上的闭环（批次 B02） | 试点任务未选定；本轮边界明确不启动批次 2 |
| SonarCloud 门禁修复 | 不在两项 P1 之内（§9） |

## 8. 决策登记

登记在本地任务资料的 `decisions.md`（不入库），原提出记录（背景、方案、建议）原样保留，只更新状态与决策结果，并写一行状态变更记录。

| 决策 | 裁定 | 登记状态 | 依据 |
|---|---|---|---|
| D-007 规划期 state.yaml 写入归属 | 批准：`/survey` 写两次（新建、定稿），执行期 `/impl` 唯一 | `APPROVED`（原 `PROPOSED`） | 修订说明 §5 |
| D-008 实施报告载体 | 批准：沿用方案「批次报告」结构；须含实际交付 SHA、实施结论、测试结果、遗留事项、当前批次状态 | `APPROVED`（原 `PROPOSED`） | 修订说明 §5 |
| D-009 本任务契约事后补建 | 仅认可为本次接线任务的历史例外，不构成通用规则 | `APPROVED_EXCEPTION`（原 `PROPOSED`） | 修订说明 §5 |
| D-010 纯文档白名单只认 `*.md`（新登记） | 收紧 D-003 第 2 条，不替代 D-003 其余条款 | `APPROVED` | 修订说明 §3 |

连带落实：任务契约与批次计划的状态由 `PENDING_APPROVAL` 改记 `APPROVED_EXCEPTION`，批准记录同步；任务契约新增「修订记录」一节，写明本轮改动与原条目的关系，原条目文字不删改；`/dispatch` 第 12 条属修订说明授权的例外。`decisions.md` 的状态枚举增加 `APPROVED_EXCEPTION`（模板未改）。

state.yaml 按写入护栏分三次写入，全程记录见 `p1-revision/state-write.txt`：①补记审查结果（两项 P1，批次转 REWORK，审查闸 FAILED）；②登记裁定（只追加一条 history）；③返工完成（批次回 IMPLEMENTED，实施完成提交改记本轮修订提交，审查闸回 PENDING 等复审）。

## 9. Git 与 PR 状态

**修订前**：见 §2。

**修订后**：本报告所在的提交即修订实施提交，包含全部修复、测试、证据与本报告；完整 SHA 与推送后的远端核对结果记在随后的收尾登记提交里（`p1-revision/git-state.txt`），也写进本地 state.yaml 的 `implementation_head`。两次提交都在 `feat/b03-pilot-wiring`，未 force push，未改写已有提交，原报告 v1 与原证据文件保留。

**PR #22**：保持 OPEN、不合并；合并须另行授权。推送后分支尖前进，等 ChatGPT 对新分支尖复审。

**SonarCloud 质量门禁（修订前已存在，本轮未处理）**：PR #22 在 `1bd5cef` 上的质量门禁为失败——新代码可靠性评级 D、安全评级 B（要求均为 A），共 42 条问题，全部落在本 PR 新增的 `fm-state.js` 与两个 shell 测试脚本：认知复杂度超限 2 处、无比较函数的排序 1 处、同一条件下的多条语句 1 处、`git` 依赖 `PATH` 查找 1 处，其余是 `node:` 前缀、集合写法、可选链、shell 脚本的位置参数与 `[`／`[[` 等约定类。本轮没有为它做重构；新增的 shell 测试沿用现有写法，可能再增同类约定问题。推送后平台会重新分析，结果以平台为准。

## 10. 尚未完成的风险与限制

1. **`/verify`、`/review` 的白名单括注未同步（需要你裁定）**。两条命令里仍写着「D-003 白名单：*.md／plans／docs」，与收紧后的校验脚本、`/dispatch`、`/impl` 不一致。未动的原因：它们是上一轮已复审的条文，任务契约 AC-004 要求与改前逐字节一致，修订说明点名的同步对象只有 `/dispatch`。建议同步收紧（各一处括注），并相应作废 AC-004 的零变化要求；裁定前，这两条命令遇到证据沿用时以校验脚本的结论为准。已登记为任务契约 Q-105、D-010 的未同步项。
2. **命令条文是提示词约束，不是机制保障**。真实会话里会不会被遵循，只能在试点任务上验证。
3. **真实任务闭环未跑**。本轮证明的是机制与测试：合成任务上写入点全过、反向用例全拦。八项里「验证／审查绑正确 SHA」「真实返工保留历史」「全新会话凭任务资料恢复上下文」仍要等试点任务（批次 B02）。
4. **`check-git` 的退出码不反映证据时效**。STALE／WHITELIST／UNKNOWN 时退出码仍是 0，调用方必须读 `EVIDENCE` 行。这是沿用原有口径，未在本轮改动；若要改成「有 STALE 即非 0」，需单独决定。
5. **非 ASCII 文件名的 `.md` 可能被误判**。git 对这类路径会转义输出，带引号的路径过不了 `\.md$`，结果是保守的 STALE，不会误放行。
6. **审查原文未随任务书提供**。`reviewed_commit` 按修订说明发布时的分支尖（`1bd5cef`）登记，审查结论以修订说明的转述为准。
7. **SonarCloud 质量门禁失败**（§9）。不影响本 PR 保持 OPEN，但在处理前不应合并。
8. **本轮新增的记录文件不算纯文档**。收尾登记提交只追加 `.txt` 与 `.snapshot` 记录，按收紧后的白名单，它们与修订实施提交之间不是 WHITELIST 关系；对账时 `--ref` 传分支尖，实施完成提交记修订实施提交。

## 11. 证据索引

- 本报告；原报告：`docs/zcode-output/reports/20261227_INFRA_WORKFLOW_STAGE3_B03_PILOT_WIRING_REPORT_v1.md`（保留）。
- 证据目录：`docs/zcode-output/evidence/b03-pilot-wiring/`，本轮新增都在 `p1-revision/`，清单见其 `README.md`。
- 修订说明：用户 2026-12-27 提供（对话附件，不入库）。
- 决策依据：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE2_DECISIONS_v1.md`（D-003 原文）。

**到此停止，等 ChatGPT 对新分支尖做独立复审。**
