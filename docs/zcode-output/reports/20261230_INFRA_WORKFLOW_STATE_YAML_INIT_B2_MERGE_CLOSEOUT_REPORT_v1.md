# state.yaml 首次初始化机制 B2：合并登记收尾（L-03）报告 v1

| 项 | 值 |
|---|---|
| 版本 | v1（DRAFT，待 ChatGPT 独立审查） |
| 日期 | 2026-12-30 |
| 任务 | B2 工具扩展批（`state-yaml-init-b2`）合并后的本地登记收尾（L-03）：仅补本地 `state.yaml`、`decisions.md` 登记，核对最终报告及整改历史与 GitHub 实际提交一致 |
| PR | #26 **MERGED**（2026-12-30；合并提交 `404ef11d48d9594df16f3bfe224f451b5413d5aa`；最终 PR Head `8ee97807d85c63805f0cb439cd62c63290a2c46e`；基线 main＝`5cf058e4edd404ac6e9310a9e0d03191e878e217`） |
| 类型 | 收尾登记报告＋证据（docs-only；不改 B2 已合并代码） |
| 分支 | `feat/state-yaml-init-b2-closeout`（基于 main＝`404ef11d`） |
| 状态 | 本报告与证据随分支发布为 OPEN PR，**不合并**；合并须另行授权 |
| 范围红线 | 只补本地 `state.yaml`、`decisions.md`（不入库）；只新增 `docs/zcode-output/` 下本报告与 closeout 证据；不改已合并代码与既有证据；不改 SOURCE_INDEX；不合并 PR；不启动 B3；不涉页面验证 |

## 1. 结论

1. **L-03 完成**：本地任务资料补全了定向整改轮与复审裁决的登记——`state.yaml` 的 `reports.review` 补两条（首轮独立审查与复审结论，注明结论只在对话里转述、无落盘报告），`history` 追加 `BATCH_REWORK`（补记定向整改轮）与 `APPROVED`（补记复审裁决与合并登记收尾）两条，`task.next_action` 更新；`decisions.md` 的决策索引补齐 D-013～D-016，文末追加 D-016。两次 `state.yaml` 写入均通过写入护栏与校验脚本，原件、备份、意图路径与行数留痕见 `docs/zcode-output/evidence/state-yaml-init/closeout/state-write-l03.txt`。
2. **最终报告与整改历史与 GitHub 实际提交一致**：PR #26 状态为 MERGED；合并提交 `404ef11d` 的双亲为 `5cf058e4`（合并前 main）与 `8ee97807`（PR Head），合并树 `9f68b122` 与 PR Head 树全等（`git diff` 空）；`gh pr view` 的提交清单与 `git rev-list 5cf058e..8ee9780` 为同一 9 个提交；两份最终报告在 main 上的 blob 与工作树逐字节一致；报告引用的每个提交都存在且各轮整改角色与提交内容一一对应（§3）。
3. **未发现不符或悬空引用**：实施报告于 `37b6b88` 创建、在 `51c24c2` 更新了头部指向与 §8 的现状注记（正文保留首轮状态，报告头部已声明）；定向整改报告三版分别落在 `51c24c2`（v1）、`690105b`（v1.1）、`8ee9780`（v1.2）；`state.yaml` 记的 `implementation_head`＝`8ee9780`、`merge_commit`＝`404ef11d`、`baseline_commit`＝`5cf058e4` 与 GitHub 实际一致；工具 sha256 `5ec4e2da…` 与证据 README 声明及本机运行副本一致；入库日志结论行（172/172、55/55、28/28、35/35、476 组 0 不同）与报告一致。
4. **发布**：收尾报告与证据已作为 docs-only 任务分支提交并推送，建 OPEN PR 供 ChatGPT 独立审查；未合并、未修改 B2 已合并代码、未开始 B3 实施。
5. **遗留不变**：审查闸 PENDING（两轮独立审查没有落盘报告，结论已登记进 `reports.review` 文本，待收口审查定论）；X-001 另立小批；B2 文档的 SOURCE_INDEX 登记待用户授权；R-01～R-03 待 B3 或模板修订时裁定；B3／B4 另行接令。

## 2. L-03 本地登记（不入库）

| 文件／写入 | 写前 → 写后 sha256（行数） | 内容 | 校验结果 |
|---|---|---|---|
| `state.yaml` W1：定向整改轮登记 | `7fc9c511…`（84 行）→ `4cec7e00…`（95 行） | `reports.review[0]` 写入首轮独立审查结论；`history[4]` 追加 `BATCH_REWORK`：补记首轮暂不通过（Q-001～Q-003、X-002）、用户裁决 X-002 方案 A（D-013）、定向整改提交 `daea994`／`45537de`／`f5d3301`、测试 172/172、SonarCloud 门禁 OK（重复率 0.0、新代码问题 0 条） | 双解析器 YAML_OK；`LINT_OK`；`DIFF_OK`（CHANGED_PATHS=11：history 新增 1 条 9 个叶子＋列表新增 2 处；意图 `batches.B01.reports.review,batches.B01.reports.review[0]`）；`check-git --ref 404ef11` GIT_OK |
| `state.yaml` W2：复审裁决与收尾登记 | `4cec7e00…`（95 行）→ `226cf5c5…`（106 行） | `reports.review[1]` 写入复审裁定（L-01／L-02 修复、L-03 留到合并登记，D-014；提交 `73458bd`、报告 v1.2 `8ee9780`）；`task.next_action` 更新为 L-03 已完成、待收口审查后 CLOSED；`history[5]` 追加 `APPROVED`：补记复审裁决、合并与 L-03 核对及收尾报告路径 | 双解析器 YAML_OK；`LINT_OK`；`DIFF_OK`（CHANGED_PATHS=11：history 新增 1 条 9 个叶子＋`reports.review[1]`＋`task.next_action`；意图 `task.next_action,batches.B01.reports.review[1]`）；`check-git --ref 404ef11` GIT_OK |
| `decisions.md` | `4b9b25bc…`（528 行）→ `c698bd4a…`（566 行） | 决策索引补 D-013（X-002 方案 A）、D-014（复审遗留处置）、D-015（PR #26 合并）、D-016（B2 合并登记收尾 L-03）；文末追加 D-016 | 索引 16 行＝决策条目 16 个；diff 仅索引 4 行与文末 D-016 一节（`closeout/decisions.md.diff`） |

- `state.yaml` 写前开工 sha256 `7fc9c511…` 与 W1 备份逐字节一致；连续两次写入的备份 sha256 分别为 `7fc9c511…`、`4cec7e00…`，与各自写前文件一致；history 原 4 条零改动（diff-check 校验旧条目未被改写）；注释与未指定字段零变化。
- 写后关键字段：`task.status`＝`MERGED`；`batches.B01.status`＝`MERGED`；`implementation_head`＝`8ee9780`；`merge_commit`＝`404ef11d`；`quality_gates`＝implementation PASSED、verification NOT_REQUIRED（纯文档批）、review PENDING（无落盘审查报告）、merge_approval APPROVED。
- 护栏全程记录与写后快照：`docs/zcode-output/evidence/state-yaml-init/closeout/state-write-l03.txt`、`state.yaml.snapshot`、`decisions.md.snapshot`、`decisions.md.diff`；`handoff.md` 已按收尾同步状态（本地，不入库）。

## 3. 与 GitHub 实际提交的一致性核对

核对方式与原始输出见 `docs/zcode-output/evidence/state-yaml-init/closeout/github-consistency.txt`（只读命令 + 结果规范化记录）。

### 3.1 PR #26 的 9 个提交与报告叙述对应

| # | 提交 | 标题 | 文件数 | 在报告／整改历史中的角色 |
|---|---|---|---|---|
| 1 | `622ec2a` | feat: state.yaml 校验工具新增 init-verify 与 V2.0 加性字段校验 | 13 | 首轮实施：新工具、测试、日志、diff、证据 README |
| 2 | `37b6b88` | docs: 新增 state.yaml 初始化机制 B2 工具扩展实施报告 | 2 | 实施报告首轮（v1） |
| 3 | `daea994` | fix: init-verify 严格核验 Tree 引用、版本分支与初始化证据 | 10 | 定向整改 Q-001～Q-003（代码、测试、日志、diff） |
| 4 | `45537de` | fix: 消除定向整改新代码的 SonarCloud 问题 | 10 | 定向整改 SonarCloud 修复（3 条 code smell；行为不变） |
| 5 | `51c24c2` | docs: 新增 B2 工具扩展批定向整改报告并更新证据说明 | 3 | 定向整改报告 v1、证据 README、实施报告头部指向与现状注记更新 |
| 6 | `f5d3301` | fix: 删除 B03 证据目录的旧校验脚本副本并改注 README，消除新代码重复 | 2 | X-002 方案 A（v1.1） |
| 7 | `690105b` | docs: 定向整改报告升 v1.1，增补 X-002 小批的复跑与门禁实测 | 1 | 定向整改报告 v1.1 |
| 8 | `73458bd` | fix: B03 既有测试默认使用新的校验脚本正本，并修正证据目录说明 | 7 | 复审遗留 L-01／L-02（v1.2） |
| 9 | `8ee9780` | docs: 定向整改报告升 v1.2，增补复审遗留 L-01／L-02 小批的验证与门禁实测 | 1 | 定向整改报告 v1.2（最终 PR Head） |

### 3.2 关键核对项

| 核对项 | 实测 | 结果 |
|---|---|---|
| PR #26 状态 | `state=MERGED`，`headRefOid=8ee9780…`，`baseRefName=main`，`mergedAt=2026-12-30T00:45:14Z` | 一致 |
| 合并提交 | `404ef11d` 双亲＝`5cf058e4`（main 前点）＋`8ee9780`（PR Head）；合并树＝`9f68b122`；PR Head 树＝`9f68b122`；`git diff 8ee9780 404ef11d` 文件数 0 | 零重跑成立 |
| 祖先关系 | `8ee9780` 与 `404ef11d` 均在 `origin/main` 历史内；`5cf058e4` 是 `8ee9780` 祖先 | 一致 |
| PR 提交清单 | `gh pr view --json commits` 与 `git rev-list --reverse 5cf058e4..8ee9780` 同为 9 个提交（逐项相同） | 一致 |
| 报告引用的提交 | 9 个 PR 提交＋基线 `5cf058e4` 均存在（`git cat-file -t`＝commit），9 个 PR 提交均在 PR Head 历史内 | 无悬空引用 |
| 实施报告最终 blob | `eb359248…`；创建于 `37b6b88`，`51c24c2` 更新头部与 §8 注记；main 与工作树 sha256 相同 | 一致 |
| 定向整改报告最终 blob | `2085aea6…`；历史 `51c24c2`（v1）→`690105b`（v1.1）→`8ee9780`（v1.2）；`8ee9780`、main、工作树 sha256 相同；版本行 v1.2 | 一致 |
| 工具 sha256 | 证据正本 `5ec4e2da…`；本机运行副本同为 `5ec4e2da…`；与证据 README 一致 | 一致 |
| 入库日志结论行 | `b2-tool-extension-test` 172/172、生命周期 55/55、P1 回归 28/28、命令文本自检 35/35、差分 476 组 0 不同（加固默认基线 11/11；改前基线 9／2 且退出码 1 为报告已载明的既有现象） | 与报告一致 |
| 本地 `state.yaml` | 引用提交全部存在；`baseline_commit`＝`5cf058e4`、`implementation_head`＝`8ee9780`、`merge_commit`＝`404ef11d` 与 GitHub 逐项一致 | 一致 |
| 本地 `decisions.md` | 索引 16 行、决策条目 16 个（D-001～D-016 齐全）；D-013～D-015 补齐索引，D-016 为本次收尾决策 | 一致 |

## 4. 改动面与闸

**入库新增文件（全部在 `docs/zcode-output/` 下；既有已合并文件零改动）**：

| 文件 | 内容 |
|---|---|
| `docs/zcode-output/reports/20261230_INFRA_WORKFLOW_STATE_YAML_INIT_B2_MERGE_CLOSEOUT_REPORT_v1.md` | 本报告 |
| `docs/zcode-output/evidence/state-yaml-init/closeout/README.md` | 证据目录说明与复跑方法 |
| `docs/zcode-output/evidence/state-yaml-init/closeout/github-consistency.txt` | GitHub 提交一致性核对原始输出 |
| `docs/zcode-output/evidence/state-yaml-init/closeout/state-write-l03.txt` | `state.yaml` 两次写入护栏全程记录（含 decisions 修改 diff） |
| `docs/zcode-output/evidence/state-yaml-init/closeout/state.yaml.snapshot` | 本地 `state.yaml` 写后快照 |
| `docs/zcode-output/evidence/state-yaml-init/closeout/decisions.md.snapshot` | 本地 `decisions.md` 写后快照 |
| `docs/zcode-output/evidence/state-yaml-init/closeout/decisions.md.diff` | `decisions.md` 本次修改 diff |

**本地、不入库**：`plans/state-yaml-init-b2/state.yaml`、`decisions.md`、`handoff.md`、`docs/session-bootstrap-prompt.md`（在途段认领）、`plans/.verify/state-yaml-init-b2/l03/`（本地核对日志）。

**闸结果**：

| 闸 | 命令／口径 | 结果 | 说明 |
|---|---|---|---|
| `state.yaml` 写入护栏 | 双解析器 `validate.js`／`validate2.js`、`lint`、`diff-check`、unified diff、`check-git --ref 404ef11` | 双解析 YAML_OK；lint／diff-check／check-git 均退出 0；变更路径与意图一一对应 | 文字记录见 `closeout/state-write-l03.txt` |
| 类型检查 | `pnpm tsc` | exit 0（0 错误） | 纯文档批，未动业务代码；日志留本地 `plans/.verify/state-yaml-init-b2/l03/tsc.log` |
| 单元测试 | `cd apps/web && pnpm exec jest src/pages/FinanceMock src/utils` | 12 套 131/131 通过，exit 0 | 对照合并前分支尖结果一致；日志留本地 |
| 改动文件 lint | 改动均为 `docs/` 下 `.md`／`.txt`／`.yaml` 快照，无 JS／TS／CSS；ESLint 不适用，规则不对 md 跑 prettier | 不适用 | — |
| 泄露闸 §4.1 | 四条 grep、全历史 grep、作者／提交者身份、边界 lint | 新增文件 0 命中；边界 lint 0 行 | 推送前执行；见推送前记录 |
| 泄露闸 §4.2 | `fm-scan.py tree`／`history`／`dist`（未登记命中须为 0） | 三项退出码 0 | 退出码 0 才推送 |
| 页面验证 | 纯文档批，无页面项 | NOT_REQUIRED | 按 `/impl` 口径记入 `state.yaml` |

**偏离方案**：无。本任务是独立复审 L-03 裁定「留到合并登记」的用户任务书范围，未改 B2 已合并代码、未合并 PR、未启动 B3。

**是否触发追加审查**：本任务要求 ChatGPT 独立审查本报告与证据（已发布 OPEN PR 待审）；不改代码与命令，不另触发 `/review` 返工。

## 5. 遗留事项（与 state.yaml 一致）

| 编号 | 事项 | 状态 |
|---|---|---|
| 审查闸 | 两轮独立审查结论只在对话里转述，没有落盘报告；已登记 `reports.review` 文本，待收口审查定论 | PENDING |
| X-001 | `check-git` 对 lint 不过的 state 静默退出 0 | 另立小批 |
| SOURCE_INDEX | B2 文档（实施报告、定向整改报告 v1.2、state-yaml-init 证据目录）登记 | 待用户授权 |
| R-01～R-03 | 契约模板缺源分支字段等三项，待 B3 或模板修订时裁定 | 未开始 |
| B3／B4 | `/init` 落地批与既有命令修订批 | 另行接令 |

## 6. 证据索引

| 证据 | 位置 |
|---|---|
| 收尾证据目录说明 | `docs/zcode-output/evidence/state-yaml-init/closeout/README.md` |
| GitHub 一致性核对 | `docs/zcode-output/evidence/state-yaml-init/closeout/github-consistency.txt` |
| `state.yaml` 写入护栏记录 | `docs/zcode-output/evidence/state-yaml-init/closeout/state-write-l03.txt` |
| 本地任务资料写后快照 | `docs/zcode-output/evidence/state-yaml-init/closeout/state.yaml.snapshot`、`decisions.md.snapshot` |
| `decisions.md` 修改 diff | `docs/zcode-output/evidence/state-yaml-init/closeout/decisions.md.diff` |
| 上游报告 | `docs/zcode-output/reports/20261229_INFRA_WORKFLOW_STATE_YAML_INIT_B2_IMPLEMENTATION_REPORT_v1.md`、`docs/zcode-output/reports/20261229_INFRA_WORKFLOW_STATE_YAML_INIT_B2_PR26_TARGETED_FIX_REPORT_v1.md`（v1.2） |
| 实施方案 | `docs/zcode-output/proposals/20261228_STATE_YAML_INITIALIZATION_IMPLEMENTATION_PLAN_v1.md` |
| 本地任务资料（不入库） | `plans/state-yaml-init-b2/`（state.yaml、decisions.md、handoff.md 等） |
