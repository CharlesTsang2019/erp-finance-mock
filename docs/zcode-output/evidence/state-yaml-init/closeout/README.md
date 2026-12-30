# state.yaml 首次初始化机制 B2：合并登记收尾（L-03）证据目录

> 任务：B2 工具扩展批（`state-yaml-init-b2`）合并后的本地登记收尾（L-03）。
> 收尾报告：`docs/zcode-output/reports/20261230_INFRA_WORKFLOW_STATE_YAML_INIT_B2_MERGE_CLOSEOUT_REPORT_v1.md`。
> 本目录为 L-03 收尾新增的证据；B2 既有证据目录与已合并文件零改动。
> 核对基准：`main`＝`origin/main`＝`404ef11d48d9594df16f3bfe224f451b5413d5aa`（PR #26 合并提交）；PR #26 最终 Head＝`8ee97807d85c63805f0cb439cd62c63290a2c46e`。

## 文件清单

| 文件 | 内容 |
| --- | --- |
| `github-consistency.txt` | 与 GitHub 实际提交的一致性核对：PR 状态、合并提交双亲与树、9 个提交清单与 gh 对照、报告与任务资料引用的提交、报告文件 blob sha256、工具 sha256、日志结论行、本地 `state.yaml`／`decisions.md` 关键字段 |
| `state-write-l03.txt` | 本地 `state.yaml` 两次写入（W1 定向整改轮登记、W2 复审裁决与收尾登记）的护栏全程记录：写前备份与 sha256、双解析器、lint、diff-check、unified diff、check-git、行数；含 `decisions.md` 的修改 diff |
| `state.yaml.snapshot` | 本地 `state.yaml` 写后快照（`plans/state-yaml-init-b2/state.yaml`，不入库正本的公开副本） |
| `decisions.md.snapshot` | 本地 `decisions.md` 写后快照（含索引 D-013～D-016 与新增 D-016） |
| `decisions.md.diff` | `decisions.md` 本次修改的 unified diff |

## 复跑（仓库根执行）

- 一致性核对：生成脚本为本地 `plans/.verify/state-yaml-init-b2/l03/gen-consistency.sh`（不入库）；核心命令为 `git rev-parse`／`git rev-list`／`git merge-base --is-ancestor`／`sha256sum` 与 `gh pr view 26 --json ...` 只读查询。
- `state.yaml` 护栏核对：`bash docs/zcode-output/evidence/b03-pilot-wiring/tests/state-write-check.sh L03-W1 <备份> <写后> 'batches.B01.reports.review,batches.B01.reports.review[0]'`；W2 的意图路径为 `task.next_action,batches.B01.reports.review[1]`。双解析器：`NODE_PATH=node_modules/.pnpm/node_modules node docs/zcode-output/evidence/b01-yaml-l2-l4/scripts/validate.js <state.yaml>` 与 `validate2.js`。
- 本目录的 `state.yaml.snapshot`／`decisions.md.snapshot` 是本地任务资料的公开副本，已按泄露闸规则核对。
