# B03 试点接线：证据目录

> 任务：工作流试点接入（`/survey` 衔接任务资料，`/impl` 与 `/dispatch` 接入 state.yaml 运行机制）
> 报告：`docs/zcode-output/reports/20261227_INFRA_WORKFLOW_STAGE3_B03_PILOT_WIRING_REPORT_v1.md`
> 状态：DRAFT，待独立审查；PR 保持 OPEN，不合并

## 说明

- 被改造的命令位于仓库本地 `.zcode/commands/`（不入库）。本目录以「改前→改后 unified diff」公开本轮改动；diff 标签用仓库相对路径＋版本括注。
- `/verify`、`/review` 本轮未改：对应 diff 为 0 字节＝未改证明（自检里有 `cmp` 断言背书）。
- 校验脚本与测试的入库副本可直接在本仓检出里复跑（默认参数不带任何本机路径）：

```bash
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/state-lifecycle-test.sh
```

## 文件清单

| 文件 | 内容 |
|---|---|
| `diffs/survey.b03.diff` | `/survey`：任务资料目录的建立、自检与定稿定点更新（两处行尾追加／拆行） |
| `diffs/impl.b03.diff` | `/impl`：state.yaml 运行机制整节（纯插入，B02 护栏条文未动） |
| `diffs/dispatch.b03.diff` | `/dispatch`：读 state.yaml 为权威运行状态（一处插入＋一处行尾追加） |
| `diffs/verify.b03.diff`、`diffs/review.b03.diff` | 0 字节＝未改证明 |
| `scripts/fm-state.js` | state.yaml 只读校验工具（lint／diff-check／check-git） |
| `tests/state-lifecycle-test.sh` | 生命周期测试：合成任务＋临时 git 仓库，正向写入点全过、反向用例全拦 |
| `tests/self-check.sh`、`tests/kept.py` | 命令文本自检：只增不改、零变化、关键词、规则文件 §1~8 本体未动 |
| `lifecycle-test.txt` | 生命周期测试日志（53/53） |
| `self-check.txt` | 命令文本自检日志（29/29；红线模式来自本地文件，不入库，故日志不含模式本身） |
| `state-write.txt` | 在本任务自己的 state.yaml 上按写入护栏做首次写入的全程记录（写前备份与摘要、锚点唯一性、写后四项与对账） |
| `state.yaml.snapshot` | 本任务 state.yaml 收尾后的快照（随收尾提交追加） |

## 未入库、只在本地的东西

命令文件本体、本地项目规则文件及其 diff、改前快照、红线模式文件、本任务的 `plans/<任务名>/` 任务资料目录（含 state.yaml 正本）。
