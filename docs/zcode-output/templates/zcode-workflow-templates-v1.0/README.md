# ZCode AI 辅助开发工作流模板集 V1.0

> 状态：模板定稿（设计层）
> 版本：1.0.0
> 修订：2026-12-28 按 D-001-R1 调整为六命令口径（新增 `/init` 首次创建 state.yaml，四步启动顺序），详见《ZCode 工作流优化阶段二设计决策记录》v1.1 与《V2.0 优化方案》修订记录。
> 用途：为 `/survey`、`/init`、`/dispatch`、`/impl`、`/verify`、`/review` 提供统一、可追溯的任务资料结构。
> 现状注记（2026-12-31，workflow-retro-1）：六命令为 V2.0 目标口径，`/init` 尚未接入（命令接入归 B3/B4）；本仓当前为五命令（`/survey`、`/impl`、`/dispatch`、`/verify`、`/review`），state.yaml 由 `/survey` 定稿时创建、`/impl` 执行期唯一维护。`/init` 接入前，本文件「六命令」「/init 创建」等表述均为目标口径，现行操作以本注记为准。
> 注意：本模板集尚不代表六个 ZCode 命令已完成适配，也不代表 ZCode 对 YAML 的读写兼容性已实测通过。

## 1. 文件清单

| 文件 | 职责 | 主要维护者 |
|---|---|---|
| `task-contract.md` | 固化任务目标、范围、约束和验收标准 | `/survey` 起草；用户批准 |
| `batch-plan.md` | 定义批次、依赖、交付物和批次验收条件 | `/survey` 起草；变更由 `/dispatch` 提出建议，由 `/impl` 落盘 |
| `state.yaml` | 唯一权威运行状态 | `/init` 首次创建；`/impl` 初始化后唯一维护；其余只读 |
| `decisions.md` | 记录决策及其演变 | 提出决策的命令记录；用户审批由用户作出 |
| `handoff.md` | 跨对话/跨执行者交接摘要 | 交接发起方维护 |
| `reports/implementation/` | 实施证据 | `/impl` |
| `reports/verification/` | 功能验证证据 | `/verify` |
| `reports/review/` | 独立审查证据 | `/review` |

## 2. 目录约定

```text
project-plans/
└── <TASK-ID>/
    ├── task-contract.md
    ├── batch-plan.md
    ├── state.yaml
    ├── decisions.md
    ├── handoff.md
    └── reports/
        ├── implementation/
        ├── verification/
        └── review/
```

报告文件建议命名：
- `B01-implementation-YYYYMMDD-HHmm.md`
- `B01-verification-YYYYMMDD-HHmm.md`
- `B01-review-YYYYMMDD-HHmm.md`

时间使用项目约定时区；若无法确定，使用 ISO 8601 UTC 时间并标注 `Z`。

## 3. 文件职责和冲突处理

1. `task-contract.md` 是批准后的任务契约，不承载动态执行状态。
2. `batch-plan.md` 是计划，不代表批次已执行或通过验收。
3. `state.yaml` 是唯一权威运行状态；报告和交接摘要不得覆盖它。
4. 报告是执行证据，必须标明目标 Git SHA；状态文件引用报告路径和对应 SHA。
5. `decisions.md` 是决策历史，不可删除旧决策；变更通过新记录及状态迁移表达。
6. `handoff.md` 只是便于交接的摘要。与其他文件冲突时，以批准的任务契约、决策记录、真实 Git 状态和证据为准，并暂停有风险的状态推进。
7. 不以文件修改时间、对话中的模糊描述或 AI 推断解决冲突。

## 4. 状态写入与并发规则

- 同一任务同一时刻只允许一个执行者写入 `state.yaml`。
- `state.yaml` 首次创建由 `/init` 执行：五项前置检查全部通过后，先写临时文件并验证，再以不覆盖方式一次性安装为正式文件；正式文件已存在且有效时 `/init` 只读复核，不覆盖、不追加 history、不重复初始化。
- 初始化后的全部状态更新由 `/impl` 唯一维护；`/survey`、`/dispatch`、`/verify`、`/review` 对 `state.yaml` 只读。
- 文件已存在但损坏、任务身份不匹配或批次清单不一致：停止并保留原件，不自动修复；「存在但损坏」不得解释为「不存在」。
- 执行前先读取最新 Git 状态和 `state.yaml`；若发现文件已被他人修改、分支/SHA 与预期不符，停止写入并报告冲突。
- 更新状态时只修改本次任务涉及的字段，保留其他批次和历史记录。
- 每次状态变更追加一条 `history`，不得静默改写历史。
- 不允许两个 ZCode 对话同时调度同一任务。
- 若无法保证单写入者，应先停止状态写入，改为输出待应用的状态变更建议。

## 5. Git SHA 与证据规则

- 实施报告记录实施基线和实施完成时 HEAD。
- 验证报告记录实际验证的 `target_commit`。
- 审查报告记录实际审查的 `target_commit`。
- 验证或审查完成后，只要目标代码发生变化，就必须判断对应证据是否过期；不能把旧 SHA 的通过结论直接用于新 SHA。
- 仅当验证/审查证据明确覆盖当前目标 SHA，或经记录的差异评估证明仍然有效时，质量闸才可保持通过。默认采用严格策略：SHA 不同即标记 `STALE` 并重新执行。
- 合并后记录 `merge_commit`；若合并产生代码变化，按任务风险和契约要求执行合并后验证。

## 6. 状态枚举

### 任务状态
`PLANNING`、`PENDING_APPROVAL`、`READY`、`IN_PROGRESS`、`BLOCKED`、`READY_TO_MERGE`、`MERGED`、`CLOSED`、`CANCELLED`

### 批次状态
`PENDING`、`READY`、`IMPLEMENTING`、`IMPLEMENTED`、`VERIFYING`、`REVIEWING`、`REWORK`、`BLOCKED`、`READY_TO_MERGE`、`MERGED`、`CLOSED`、`CANCELLED`

### 质量闸状态
`NOT_REQUIRED`、`PENDING`、`RUNNING`、`PASSED`、`FAILED`、`BLOCKED`、`STALE`

### 风险等级
- `R1`：低风险；影响局部、可快速回滚，不触及关键数据/安全/业务规则。
- `R2`：中风险；涉及多个模块、接口/数据影响或较大回归面。
- `R3`：高风险；涉及业务规则、权限、安全、数据迁移/删除、生产环境或难以回滚的操作。

风险等级由 `/survey` 提出并说明依据；提高风险等级可自主采取，更改为较低等级必须说明理由并经用户确认。

## 7. 质量闸通用规则

- 实施自检、功能验证、独立审查是不同证据，不可互相替代。
- `NOT_REQUIRED` 必须有适用性理由，不能用来规避失败项。
- 未执行的必需检查不能标记 `PASSED`。
- `BLOCKED` 不等于通过；`STALE` 不等于通过。
- R3 任务必须明确用户审批点、回滚/恢复方案和合并后验证要求。
- 用户批准合并必须记录批准人/方式/时间或可追溯证据；AI 不得自行批准。
- 发现超出契约的变更时，先暂停相关工作并提出决策请求。

## 8. 模板使用顺序

1. `/survey` 形成任务契约和批次计划；用户确认任务契约/计划。
2. `/init` 五项前置检查通过后首次创建 `state.yaml`（唯一创建者）；正式文件已存在且有效时只读复核。
3. `/dispatch` 检查依赖和状态，选择可执行批次并生成执行指令。
4. `/impl` 按契约实施，完成自检并生成实施报告。
5. 根据风险与任务类型，执行 `/verify` 和 `/review`。R2/R3 默认先验证再独立审查；若需要先审查设计/代码结构，可由任务契约明确顺序。
6. `/dispatch` 核对质量闸、SHA、审批和依赖，决定是否可进入待合并状态。
7. 合并后记录合并 SHA，执行契约要求的合并后验证，再关闭任务。

## 9. 适配声明

V1.0 先冻结模板语义和结构。正式接入现有六个命令前，应执行只读兼容性盘点，重点验证：
- 命令是否能稳定读取/写入 YAML；
- 命令之间如何引用公共规则和模板；
- 多对话/多执行者的状态写入冲突如何防止；
- 返工、多轮验证、多轮审查如何保留历史；
- 命令能否在报告中准确记录 Git SHA 和证据路径。

在完成适配前，禁止仅凭本模板推定现有命令已经具备上述能力。
