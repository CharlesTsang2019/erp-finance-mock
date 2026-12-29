# B03 试点接线：证据目录

> 任务：工作流试点接入（`/survey` 衔接任务资料，`/impl` 与 `/dispatch` 接入 state.yaml 运行机制）
> 报告：`docs/zcode-output/reports/20261227_INFRA_WORKFLOW_STAGE3_B03_PILOT_WIRING_REPORT_v1.md`（实施与测试）
> 修订报告：`docs/zcode-output/reports/20261227_INFRA_WORKFLOW_STAGE3_B03_PR22_P1_REVISION_REPORT_v1.md`（PR #22 两项 P1 的定向修订）
> Q-105 修订报告：`docs/zcode-output/reports/20261227_INFRA_WORKFLOW_STAGE3_B03_PR22_Q105_REVISION_REPORT_v1.md`（`/verify`、`/review` 白名单括注同步与 AC-004 定向例外）
> 门禁整改报告：`docs/zcode-output/reports/20261227_INFRA_WORKFLOW_STAGE3_B03_PR22_SONARCLOUD_REMEDIATION_REPORT_v1.md`（PR #22 的 SonarCloud 质量门禁：问题分类、修复、差分与回归）
> 状态：DRAFT，待独立复审；PR 保持 OPEN，不合并

## 说明

- 被改造的命令位于仓库本地 `.zcode/commands/`（不入库）。本目录以「改前→改后 unified diff」公开改动；diff 标签用仓库相对路径＋版本括注。
- 测试的入库副本可直接在本仓检出里复跑（默认参数不带任何本机路径）。校验脚本已不在本目录（见下方清单），复跑时用参数把工具路径指向新正本 `docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js`：

```bash
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/state-lifecycle-test.sh docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/p1-regression-test.sh docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/tool-hardening-test.sh "" docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js
```

- **哪些记录属于哪一轮**：`tests/` 下是**当前版本**（已含 P1 修订与质量门禁整改）；根下的日志与快照（`lifecycle-test.txt`、`self-check.txt`、`state-write.txt`、`state.yaml.snapshot`、`diffs/*.b03.diff`）是**修订前**的实施记录，原样保留、未覆盖，对应实施完成提交 `ee9b9d3`（当时的脚本版本见该提交）；P1 修订轮的全部记录在 `p1-revision/`；Q-105 修订轮的记录在 `q105/`；质量门禁整改轮的记录在 `sonar/`。

## 文件清单（实施轮，修订前）

| 文件 | 内容 |
|---|---|
| `diffs/survey.b03.diff` | `/survey`：任务资料目录的建立、自检与定稿定点更新（两处行尾追加／拆行） |
| `diffs/impl.b03.diff` | `/impl`：state.yaml 运行机制整节（纯插入，B02 护栏条文未动） |
| `diffs/dispatch.b03.diff` | `/dispatch`：读 state.yaml 为权威运行状态（一处插入＋一处行尾追加） |
| `diffs/verify.b03.diff`、`diffs/review.b03.diff` | 0 字节＝未改证明 |
| `lifecycle-test.txt` | 生命周期测试日志（53/53，修订前的脚本与工具） |
| `self-check.txt` | 命令文本自检日志（29/29，修订前的脚本；红线模式来自本地文件，不入库，故日志不含模式本身） |
| `state-write.txt` | 在本任务自己的 state.yaml 上按写入护栏做首次写入的全程记录 |
| `state.yaml.snapshot` | 本任务 state.yaml 收尾后的快照（修订前，随收尾提交追加） |

## 文件清单（当前版本）

| 文件 | 内容 |
|---|---|
| `scripts/fm-state.js`（已删除） | 原为 state.yaml 只读校验工具（lint／diff-check／check-git）的入库副本，含 P1 修订与质量门禁整改。正本自 state.yaml 初始化机制 B2（PR #26）起是 `docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js`：本副本的加性超集，三项子命令行为不变（差分见该目录的 README）。本副本与正本逐段重复，已删除；删除前的版本留在 git 历史（如提交 `5cf058e4edd404ac6e9310a9e0d03191e878e217` 的同路径），`tests/tool-hardening-test.sh` 的差分基线仍从这里取 |
| `tests/state-lifecycle-test.sh` | 生命周期测试：合成任务＋临时 git 仓库，正向写入点全过、反向用例全拦（55 条） |
| `tests/p1-regression-test.sh` | P1 反向测试：T01～T19 及补充、对照用例（28 条），全部走 `check-git` 端到端 |
| `tests/self-check.sh`、`tests/kept.py` | 命令文本自检（35 条）：以 Q-105 修订前的命令文本为基线，`/verify`、`/review` 各恰好改一行且只有白名单括注，其余三条命令零变化（P1 轮的断言与日志见 `p1-revision/`） |
| `tests/state-write-check.sh` | state.yaml 写入后的统一核对（lint、diff-check 意图路径、check-git 对账） |
| `tests/tool-hardening-test.sh` | 质量门禁整改轮新增：整改后的校验脚本对整改前入库副本（基线提交里的版本）的差分测试（68 份语料×7 组调用），外加 git 解析的新行为与边界（找不到 git、PATH 相对路径项、无执行权限的同名文件、同名目录） |

## `p1-revision/`（修订轮记录）

| 文件 | 内容 |
|---|---|
| `fm-state.p1.diff` | 校验脚本修订前→修订后的完整 diff |
| `diffs/dispatch.p1.diff`、`diffs/impl.p1.diff` | `/dispatch`、`/impl` 修订前→修订后（各两行逐行改写） |
| `diffs/survey.p1.diff`、`diffs/verify.p1.diff`、`diffs/review.p1.diff` | 0 字节＝修订轮未改证明 |
| `lifecycle-test.txt` | 生命周期测试日志（55/55） |
| `p1-regression-test.txt` | T01～T19 及补充用例日志（28/28），每条下面印实际状态行 |
| `tests-on-pre-revision-tool.txt` | 同一套测试改跑修订前的工具副本：反向 0/28、生命周期 53/55（证明用例能拦下旧行为） |
| `self-check.txt` | 命令文本自检日志（35/35） |
| `pr22-whitelist-check.txt` | PR #22 差异文件的白名单归类＋`check-git` 端到端判定 |
| `sha-binding-check.txt` | 对本任务真实 state.yaml 的 SHA 绑定检查 |
| `leak-gate.txt` | 推送前泄露闸记录 |
| `state-write.txt`、`state.yaml.snapshot` | 修订轮在本任务 state.yaml 上的三次写入记录与收尾快照（随收尾登记提交追加） |
| `git-state.txt` | 修订实施提交的完整 SHA 与本地／远端状态（随收尾登记提交追加） |

## `q105/`（Q-105 修订轮记录）

| 文件 | 内容 |
|---|---|
| `diffs/verify.q105.diff`、`diffs/review.q105.diff` | `/verify` 第 25 行、`/review` 第 17 行的白名单括注：修订前→修订后（各只有 1 行改写） |
| `diffs/survey.q105.diff`、`diffs/impl.q105.diff`、`diffs/dispatch.q105.diff` | 0 字节＝本轮未改证明 |
| `self-check.txt` | 命令文本自检日志（35/35） |
| `p1-regression-test.txt`、`lifecycle-test.txt` | 本轮重跑的 P1 回归（28/28）与生命周期测试（55/55）；校验脚本本轮未改 |
| `sha-binding-check.txt` | 对本任务真实 state.yaml 的 SHA 绑定检查 |
| `unchanged-check.txt` | 未修改内容核验：其余命令、校验脚本、模板、业务代码与改前一致 |

## `sonar/`（质量门禁整改轮记录）

| 文件 | 内容 |
|---|---|
| `issues-before.txt` | 整改前的问题清单：66 条 OPEN 逐条列出（Issue Key、规则、类型、位置、平台说明、处理结论），另列 6 条已关闭；末尾有按规则的汇总 |
| `quality-gate-before.txt` | 整改前的质量门禁状态（PR #22，头提交 `f24773d`） |
| `fm-state.sonar.diff` | 校验脚本 Q-105 修订提交→质量门禁整改后的完整 diff |
| `tool-hardening-test.txt` | 差分测试日志（476 组输出与退出码全部相同）与加固测试日志（11/11） |
| `differential-detection-check.txt` | 反向对照：把整改后的工具故意改错两处，差分报出 3 组不同 |
| `p1-regression-test.txt`、`state-lifecycle-test.txt`、`self-check.txt` | 整改提交当次重跑的原有三套测试（28/28、55/55、35/35） |
| `post-fix-*.txt` | 第一次补充修复（`b4cb916`）后的四套测试重跑记录；平台复扫后那条新报问题仍在，所以有下面一组 |
| `fix2-*.txt` | 第二次补充修复（`8c1d753`，最终代码）后的四套测试重跑记录（28/28、55/55、35/35，差分 476 组全同、加固 11/11） |
| `quality-gate-after.txt` | 推送后逐次复扫的质量门禁状态（整改提交与两次补充修复），以及最后一次分析的条件明细 |
| `issues-after.txt` | 整改后问题记录的最终状态：未解决 0 条，已关闭且处置为 FIXED 73 条，逐条列 Issue Key 与关闭时间 |
| `leak-gate.txt` | 每次推送前的泄露闸记录 |
| `state-write.txt`、`state.yaml.snapshot` | 本轮在本任务 state.yaml 上的两次写入记录（含一次意图路径写错后重跑的如实记录）与收尾快照 |
| `git-state.txt` | 本轮各提交的完整 SHA、逐次推送与回读、PR 状态（收尾登记提交推送前读取） |

## 未入库、只在本地的东西

命令文件本体、本地规则文件及其 diff、改前快照（三轮各一份）、红线模式文件、本任务的 `plans/<任务名>/` 任务资料目录（含 state.yaml 正本、决策记录、契约与批次计划）。
