# state.yaml 首次初始化机制：实施实施方案

| 项 | 值 |
| --- | --- |
| 版本 | v1（DRAFT，待 ChatGPT 独立复审与项目负责人批准；批准前不实施任何改造） |
| 日期 | 2026-12-28 |
| 编制基线 | `main`＝`42074bf74a9b522c07013e4a44e0bfdcc3a90555`（PR #23 合并后）；2026-12-28 只读核验本地与 origin 一致、工作树干净 |
| 设计依据 | 《ZCode 工作流 V2.0：state.yaml 首次初始化机制实施交接》（2026-12-28，下称「交接」；其中决策已由用户逐项确认，本方案不重开讨论）；V2.0 设计方案；D-001～D-006 决策记录 |
| 实施授权边界 | 本文件只是实施方案。实施须另行建立任务契约并取得授权（交接 §6.3）；本文件不构成对命令、模板、脚本、状态文件或仓库的任何改动授权 |
| 任务命名建议 | 实施任务名 `state-yaml-init`（分支 `feat/state-yaml-init`，证据目录 `docs/zcode-output/evidence/state-yaml-init/`） |

## 1. 任务定位与范围锁定

在现有工作流上落地独立 `/init` 命令，解决 V2.0 任务首次创建 `state.yaml` 的问题，并修正命令、模板与正式文档中的旧口径。核心调用顺序扩展为四步：

```text
/survey <需求>
/init <任务目录>
/dispatch <任务目录>
/impl <任务目录> <批次编号>
```

成功标准（交接 §1）：首次初始化安全、可重复验证、失败关闭，不破坏旧任务兼容性。**不是**建设跨服务器工作流平台。

明确不做（交接 §4 与 §7，全部暂缓，不得纳入任何实施 PR）：跨服务器 `/impl handoff`、执行权代次与接管；Git Bundle 跨服务器同步与包装 Commit；第三恢复存储、六操作存储接口、自动检查点同步；存储容量/归档/清理平台；分布式锁与并发保护；完整 L0～L3 任务变更审批平台；批次闭环与收口流程重构；第七个标准命令；重写 `fm-state.js`（只允许最小扩展）。

## 2. 基线核验结果（2026-12-28 只读盘点）

### 2.1 仓库与命令基线

- `HEAD`＝`origin/main`＝`42074bf7`，工作树干净，远端无在途任务分支——与交接 §2 基线一致，无需重新盘点。
- 本机真实命令文件（`.zcode/commands/`，不入库）：`survey.md`（43 行）、`impl.md`（42 行）、`dispatch.md`（22 行）、`verify.md`（33 行）、`review.md`（28 行）。本方案的全部命令修订点均按这五份真身当前文本定位（交接 §2.2 第 8 条要求，已执行），不以仓库历史 diff 为准。
- 模板（`docs/zcode-output/templates/zcode-workflow-templates-v1.0/`）：`state.yaml`（50 行）、`task-contract.md`（115 行）、`batch-plan.md`（76 行）、`decisions.md`（52 行）、`README.md`（118 行）、`handoff.md`（54 行）。
- 全库 `git grep` 无 `workflow_version`、无 `/init` 实现——与交接结论一致（GitHub 检索复核过）。

### 2.2 旧规则冲突与缺口清单（含已核实出处）

| 编号 | 冲突/缺口 | 已核实出处 |
| --- | --- | --- |
| C1 | V2.0 设计仍写「五个标准命令」「不增加第六个标准命令」 | V2.0 设计 L80、L96、L105、L250、L1148、L1163、L1352；§6 各小节标题同口径 |
| C2 | D-001 正式记录写「/impl 唯一写入者」，新增 `/init` 须以修订记录覆盖，保留原批准历史 | 决策记录 L13～L20（索引）、L24～L40（正文）；V2.0 设计 L134 |
| C3 | 模板 README 过时：`/dispatch` 协调更新状态、`/survey` 初始化状态文件、五命令、旧调用顺序 | 模板 README L5、L6、L13、L14、§4（L54～L61）、§8（L100～L107）、L111 |
| C4 | `task-contract.md` 模板没有 `workflow_version` 字段与任务修订号 | 模板全文（头部元数据 L3～L7、§1、§12 均无） |
| C5 | `state.yaml` 模板示例 `status: "PLANNING"`、单批次 `B01`，须保证 `/init` 生成的初始状态符合批准规则，且不把单批次样例硬编码为所有任务结构 | 模板 L11、L15、L19～L41 |
| C6 | 旧规则三处互相矛盾：`/impl` 命令 L27 写「state.yaml 不存在＝沿用旧流程（初值只由 /survey 建）」；`/survey` 命令 L31/L37 实际承担建档与定稿写入；而 D-001 与 V2.0 设计 L269 说 `/survey` 不应写——三处口径互斥，全部被 D-001-R1 取代 | `/impl` L26～L28；`/survey` L27～L37；决策记录 D-001；V2.0 设计 L267～L269、L1317 |
| C7 | `/dispatch` 缺 V2.0 版本门禁与缺 state.yaml 失败关闭规则 | `/dispatch` L8（只读读取段无任何版本判定） |
| C8 | 命令真身不入库，实施者必须读本机真身；仓库 diff 只是证据 | 证据目录 README「未入库、只在本地的东西」节 |

### 2.3 现有测试与证据基线

- `fm-state.js`（364 行，证据目录 `scripts/`）：只读校验工具，现有 `lint`／`diff-check`／`check-git` 三个子命令；双解析（js-yaml＋yaml）、history 只增不篡改、`check-git --ref` 必填不回退。必须保持只读，不得改成状态写入工具。
- 测试基线（交接 §2.1 数字与证据目录 README 一致，均为修改前基线，**不能代替本次新增场景的测试**）：生命周期 55/55、P1 回归 28/28、命令文本自检 35 项、工具差分 476 组全同＋加固 11/11。测试可从仓库检出直接复跑（`bash docs/zcode-output/evidence/b03-pilot-wiring/tests/<脚本>`）。
- 命令文本自检脚本含「命令数量仍为 5」断言（`tests/self-check.sh` L24）；本任务须把命令数口径改为 6，并按交接 §5 要求新增 `/init` 行为测试——**不能只改期望数字**。
- B02 YAML 安全写入护栏（写前完整读取、备份、定点修改、双解析、差异核对、SHA256/cmp 恢复核验）在 `/impl` 命令中逐字保留（本任务只改其写入者括注）；首次创建是新场景，按交接 §3.5 另建「临时文件验证＋不覆盖创建」机制。

## 3. 已确认设计决策（引用交接，不重开）

### 3.1 D-001-R1：状态写入职责分阶段（六命令职责矩阵）

D-001 原始批准历史完整保留；正式记录追加「R1 修订」（见 §5 文件清单），修订只把**首次创建权**交给 `/init`：

| 命令 | 对 state.yaml 的权限 | 职责要点 |
| --- | --- | --- |
| `/survey` | 不创建、不修改 | 只产出任务资料（契约/计划/决策/交接骨架）与状态初值建议 |
| `/init` | 唯一的一次性创建者 | 仅在正式 `state.yaml` 不存在时首次创建；成功后对其只读 |
| `/impl` | 初始化完成后唯一维护者 | 全部状态更新、批次补记、终态登记；缺 V2.0 state 即停，不自动初始化；保留 B02 写入护栏 |
| `/dispatch` | 只读 | V2.0 门禁＋新旧任务识别＋`INITIALIZED` 证据校验 |
| `/verify`、`/review` | 只读 | 不改职责，只做必要自检 |
| `fm-state.js` | 只读工具 | 校验能力可扩展，不获得任何写文件能力 |

不增加第二个执行期维护者；单任务单写入者纪律保留；D-004（并发保护缓建）不受影响。

### 3.2 `workflow_version` 与新旧任务兼容

- 任务版本标识落在 `task-contract.md`：机器可识别字段 `workflow_version: "2.0"`（≠ `state.yaml` 的 `schema_version: "1.0"`，两个概念不得混淆）；首次任务资料修订号 `R1`；本次只实现初始化时建立 R1，后续变更治理不展开。
- 版本判定以契约机器字段为唯一来源，判定顺序（`/dispatch` 与 `/impl` 同一口径）：
  1. `workflow_version: "2.0"` → V2.0 路径：必须有存在且通过校验的 `state.yaml`；
  2. 其他明确版本值 → 停止，不擅自降级；
  3. 无字段且能从既有任务资料/历史**指认**是旧任务 → 旧兼容路径，不强制迁移、不强制建 state；
  4. 无字段且无法判定 → 停止并向用户确认；禁止以目录时间、文件时间或 AI 猜测判定。
- 旧任务证据的可指认标准（满足其一并结合资料形态）：①方案路径形态调用（无任务目录）；②任务资料无 `INITIALIZED` 记录且无 V2.0 新增字段（`workflow_version` 镜像、`revision`、`baseline_tree`）；③会话引导词在途段或归档登记可查。该标准写入 `/dispatch`、`/impl` 文本。
- V2.0 状态文件损坏、身份冲突、契约/批次计划不一致、`INITIALIZED` 凭证缺失或异常：一律失败关闭，不写、不修复。

### 3.3 `/init` 五项强制前置检查

五项全部通过才允许创建，任何一项失败即停止（判定依据逐项留痕，引用 文件：行号）：

1. `task-contract.md` 明确标记 `workflow_version: "2.0"`（机器识别字段存在且可解析）；
2. 契约已定稿，存在用户批准记录，批准版本与当前文件一致（§12 批准记录的版本号与机器字段互核）；
3. `batch-plan.md` 已定稿并获批准，批次目标、顺序、依赖和验收要求明确（批次键形如 B01，依赖只引用已定义批次、无环）；
4. 影响本次开工的关键决策均已确认；未解决事项被明确标记为非阻塞并说明影响范围；
5. 契约、批次计划、决策记录之间没有任务范围、批次目标、依赖或验收条件冲突。

`/init` 只验证：不替用户批准，不自行补做业务决策，不擅自修改正式任务资料。

### 3.4 首次 `state.yaml` 初始值

- `task.status: READY`；
- `task.current_batch` 指向批准批次计划中**首个可执行批次**（依赖为空的最早批次；不假定一定是 B01——有依赖的批次在初始化时不可能就绪，若不存在任何零依赖批次则门槛 3 失败）；该批次 `READY`，其余批次 `PENDING`；
- 尚未产生的 Git 执行/验证/审查/合并 SHA 均 `null`；实施、验证、审查报告数组均空；
- 所有尚未执行的质量闸初始 `PENDING`，不得伪造 `PASSED`（也不得写 `NOT_REQUIRED`）；
- `history` 有且仅有一条真实 `INITIALIZED`：时间取实测时间，证据引用本次实际检查的任务资料；
- `contract_version`／`plan_version`／分支信息取自契约与计划载明值；`schema_version` 保持 `"1.0"`。

### 3.5 创建、重试与失败关闭

临时文件验证后正式创建、重复执行只读复核、异常失败关闭（交接 §3.5 十条全收）：

1. 完成五项前置检查；2. 任务目录同一文件系统内创建临时状态文件；3. 回读临时文件，执行 YAML 双解析、结构、任务身份、批次清单、初始状态与 history 检查；4. 全部通过后用经验证的**不覆盖创建**方式安装为正式 `state.yaml`，禁止普通覆盖式 `mv`；5. 安装后再次回读、双解析、复核；6. 成功后只输出初始化报告，不自动进入 `/dispatch` 或 `/impl`；7. 重复执行：正式文件存在、有效且身份/版本/批次与当前批准资料一致 → 只读复核，不写、不覆盖、不重复追加 `INITIALIZED`；8. 文件存在但损坏、身份不匹配或批次不一致 → 停止并保留原件，不自动修复；9. 中断残留的临时文件必须重新对照当前批准资料验证，无法证明一致即停止，不得因残留存在就直接转正（重试一律走完整重建）；10. 不覆盖已有 `state.yaml`，「存在但损坏」不得解释为「不存在」。并发竞争下不覆盖已有目标（§4.4 机制保证）。

### 3.6 Git Tree 快照（仅本地最小部分，交接 §3.8）

- 允许任务资料未提交即初始化：不要求先提交到正常分支、不改用户正式 Git Index、不建业务 Commit；
- 用独立临时 Git Index 收集三份权威资料（`task-contract.md`、`batch-plan.md`、`decisions.md`）生成 Tree，建立任务版本 R1 独立引用，建议命名 `refs/zcode/task-baselines/<task-id>/R1`；
- `state.yaml` 记录任务修订号与 Tree OID/引用，使初始化对应的已批准资料可追溯；
- 不使用逐文件 SHA256 作为长期基线；
- Tree Bundle 跨服务器传输、包装 Commit、远端同步与版本迁移不在本次范围。

### 3.7 初始化报告与标准调用顺序

`/init` 不创建额外持久化报告文件；会话输出完整初始化结果（任务身份、五项检查、版本、批次状态、正式文件路径、Tree 锚点、`INITIALIZED` 记录、关键验证结论）。`state.yaml` 中的 `INITIALIZED` history 是唯一正式初始化凭证；`/dispatch` 必须独立读取实际文件验证，不信任 `/init` 会话输出。四步显式独立调用（§1），步骤间不自动串联；标准命令从五个扩展为六个。

## 4. 技术实现设计

### 4.1 契约机器识别字段（模板 `task-contract.md`）

头部引用块之后新增机器识别代码块（位置与键名固定，`/init`／`/dispatch`／`/impl` 按此提取）：

```yaml
# /init 机器识别字段（键名勿改；workflow_version 是工作流版本，≠ state.yaml 的 schema_version）
workflow_version: "2.0"
task_revision: "R1"
```

同时：头部引用块补「工作流版本：`2.0`」「任务资料修订号：`R1`」两行人读口径；§12 批准记录新增「批准的工作流版本/资料修订号」行，作为门槛 2「批准版本与当前文件一致」的机械互核锚点。字段提取依赖此固定格式（见 §9 待技术验证第 5 项）。

### 4.2 `state.yaml` 模板：新增字段与 schema 兼容

`schema_version` 保持 `"1.0"`，采用**加性可选字段**扩展（不改已有字段语义；旧 state 文件不受影响）：

```yaml
task:
  # ……现有字段不变……
  workflow_version: "2.0" # 工作流版本镜像，/init 取自契约并校验一致；旧任务文件无此字段
  revision: "R1" # 任务资料修订号，/init 建立
  baseline_tree: # 初始化资料 Tree 快照锚点
    ref: "refs/zcode/task-baselines/<TASK-ID>/R1" # 引用建立失败降级时为 null
    tree_oid: "<40 位小写十六进制 tree 对象号>"
```

头部注释改为三行权限口径：「首次创建＝/init（唯一创建者，五项检查＋临时文件验证＋不覆盖安装）；初始化后维护＝/impl（唯一维护者，B02 护栏）；其余命令只读」。示例批次仍用单批次 B01 形态，但注明「/init 按批准批次计划生成实际批次清单，不套用单批次样例」。是否需要把该加性扩展登记为 schema 语义说明（而非 bump 到 1.1）——交 ChatGPT 复审确认（§7 R4）。

### 4.3 `fm-state.js` 最小扩展（保持只读）

推荐设计（形态可在实施批次按最小改动原则微调）：

1. `lint` 加性校验：`task.workflow_version`（存在时须为 `"2.0"`）、`task.revision`（存在时须匹配 `^R\d+$`）、`task.baseline_tree`（存在时须为映射：`tree_oid` 40 位小写十六进制、`ref` 字符串或 null）。**不新增必填键**，旧文件 lint 行为零变化。
2. 新增只读子命令 `init-verify <state.yaml> --task-dir <任务目录> [--repo <仓库根>] [--expect-initial]`：
   - 基座复用现有 `dualParse`＋`lintState`；
   - 身份校验：契约机器字段提取并与 `task.workflow_version`/`task.revision` 互核；`task.id` 与契约任务 ID 互核；
   - 批次校验：`batch-plan.md` 批次总览表提取批次键与依赖（按模板固定格式正则锚定，解析失败即失败关闭），与 state 批次键集合、依赖引用互核；
   - 初始化凭证校验：`INITIALIZED` history 恰好一条；
   - `--expect-initial`（`/init` 专用）：另验 §3.4 全部初始值（READY/首个可执行批次 READY/其余 PENDING/SHA 全 null/报告空/闸全 PENDING/history 仅一条 INITIALIZED）；
   - `--repo` 时校验 `baseline_tree.tree_oid` 对象存在、非 null 的 `ref` 可解析。
   - 全程零写文件；退出码与结论行风格沿用现有工具（`INIT_VERIFY_OK`／`INIT_VERIFY_FAIL`，失败细节逐行）。
3. `diff-check`／`check-git` 行为不变。对 B03 既有真实 state 快照跑新旧工具的差分对照（沿用 B03 476 组差分方法），锁定「旧文件零行为变化」。
4. 本机运行副本（AGENTS.md「项目参数」登记的校验脚本）与仓库证据目录正本同步更新，两份一致列为本任务验收项。

### 4.4 不覆盖创建机制【待技术验证】

候选（同文件系统内、原子、目标存在即失败）：

- **首选：硬链接安装**——`ln <临时文件> <正式文件>`（`ln` 缺省不覆盖，目标存在即 EEXIST 失败），成功后 `rm <临时文件>`。临时文件与目标同目录（同一文件系统），内容已经验证，硬链接安装后字节不变；`ln` 与 `rm` 之间中断只留下双链接同内容，属良性残留，重入时走「已存在→只读复核」路径。
- **备选：bash noclobber 重定向**——子 shell 内 `set -C` 后 `cat <临时文件> > <正式文件>`（O_EXCL 创建，目标存在即失败）。缺点：中断可能在目标留下截断文件（落入「存在但损坏」失败关闭路径，可检出但不如首选干净）。

**待技术验证**（交接 §3.5 明确要求在目标 Debian 环境实测，不得凭命令名称推断）：①`ln` 的 no-clobber 语义与原子性在本机 coreutils/bash 版本下的实测（预建目标→`ln` 必须非零退出且目标逐字节不变；并发双初始化竞争模拟）；②备选方案的对照实测；③两方案实测均不过时停下报用户改方案。验证脚本与日志落证据目录。

### 4.5 Tree 快照实现【待技术验证】

流程（`/init` 内执行；GIT_INDEX_FILE 只在子 shell 作用域生效，用后即删临时 index）：

```bash
cd <任务目录>
(
  export GIT_INDEX_FILE="$PWD/.init-tmp-index"
  git read-tree --empty
  git update-index --add task-contract.md batch-plan.md decisions.md
  TREE_OID=$(git write-tree)
  git update-ref "refs/zcode/task-baselines/<task-id>/R1" "$TREE_OID"
)
rm -f .init-tmp-index
```

- `update-index --add` 直接读工作区文件内容，不要求资料已提交；用户正式 index 因 GIT_INDEX_FILE 隔离而不被触碰；不建 Commit、不改 HEAD。
- **待技术验证**：①`git update-ref` 直接指向 tree 对象（非 commit）的可行性与工具兼容面（`rev-parse`／`cat-file -t`／克隆与 pull 行为）；②引用建立失败后的降级路径——state 只记 `tree_oid`、`ref` 记 null，此时 tree 对象无引用锚定，可能被 GC，须实测并在证据中记录生存期结论；③测试须断言用户 index 与 HEAD 零变化（前后各取 `git rev-parse HEAD`、`git status --porcelain`、`git ls-files -s` 比对）。

### 4.6 `/init` 命令文本（定稿草案，实施时原样落盘 `.zcode/commands/init.md`）

````markdown
---
description: 初始化 V2.0 任务状态：五项前置检查通过后一次性创建 state.yaml（唯一创建者），完成即停；不实施、不调度
argument-hint: "<任务目录>"
---
按省额度模式做。这是「$ARGUMENTS」的状态初始化任务。/init 是 state.yaml 唯一的一次性创建者（D-001-R1）：只在正式 state.yaml 不存在时首次创建；初始化成功后本命令对它只读。不开始实施（/impl 做）、不做调度（/dispatch 做）。
模型自检：门槛判定属裁决性质，默认用 AGENTS.md「项目参数」里的强模型；实际模型不同且用户没注明时，提醒一句再继续。

【输入与总闸】任务目录＝参数指向的目录，须含 task-contract.md、batch-plan.md、decisions.md，缺任一即停。读契约的机器识别字段（文首 yaml 代码块）：workflow_version 不为 "2.0" 即停（本命令只服务 V2.0 任务；旧任务不经 /init）。全程只允许写两类文件：本命令的临时文件，与全部检查通过后的正式 state.yaml；不改三份资料、不建分支、不做其他任何 git 写操作（Tree 快照的独立 index 与引用除外，见下）。

【五项前置检查】逐项检查、逐项记录判定依据（引用 文件:行号），任一不过＝输出失败项并停止，不创建任何文件：
1. 契约机器识别字段 workflow_version: "2.0" 存在且可解析，task_revision 存在。
2. 契约已定稿：状态 APPROVED，§12 批准记录齐备，且批准的契约版本/资料修订号与机器识别字段一致。
3. batch-plan.md 已定稿并批准：状态 APPROVED、§7 批准记录齐备；批次总览的批次键、目标、依赖、验收条件明确（批次键形如 B01，依赖只引用已定义批次、无环）。
4. decisions.md 无未决阻塞项：PROPOSED/待确认决策都已由契约「待确认事项」明确标记为非阻塞并写明影响范围；有阻塞即停。
5. 三份资料交叉一致：任务 ID、批次清单与依赖、验收口径无事实冲突；契约载明 source_branch/target_branch（缺即视为资料不完整，停止）。
/init 只验证：不替用户批准、不补做业务决策、不修改正式任务资料。

【已存在 state.yaml：只读复核或停止，永不覆盖】
- 正式 state.yaml 存在时：跑校验脚本 init-verify（只读，脚本见 AGENTS.md「项目参数」）。通过且任务身份（task.id、workflow_version 镜像、revision）与批次清单同当前批准资料一致 → 只读复核：输出复核结论，不写任何文件、不追加 history、不重复初始化。
- 文件损坏（解析或 lint 失败）、身份不匹配或批次清单不一致 → 停止并保留原件，报用户；不自动修复。「存在但损坏」不得解释为「不存在」。

【残留临时文件】发现本命令临时文件（.state.yaml.init-tmp*、.init-tmp-index*）：一律不直接转正。报告残留，走完整重建流程；只有本轮新建并验证通过的临时文件才能安装；旧残留在本轮安装成功后清理，重建失败则保留现场报用户。

【Tree 快照（初始化资料锚点）】用独立临时 index 收集三份权威资料，不动用户 index、不建 commit、不改 HEAD、不碰任何分支：
1. 子 shell 内设 GIT_INDEX_FILE 指向任务目录内临时 index；git read-tree --empty 后 git update-index --add 三份资料（cwd＝任务目录）。
2. git write-tree 得 tree_oid。
3. git update-ref refs/zcode/task-baselines/<task-id>/<revision> <tree_oid>；引用建立失败＝降级：state 只记 tree_oid、ref 记 null，输出降级说明，不因此失败。
全程不使用逐文件 SHA256 作基线；临时 index 用后即删。

【组装初始 state.yaml（写临时文件）】按模板结构与本次批准资料生成：
- task.status=READY；current_batch＝批准批次计划中首个可执行批次（依赖为空的最早批次，不假定是 B01；不存在零依赖批次＝门槛 3 失败）；该批次 status=READY，其余批次 PENDING。
- contract_version/plan_version 取契约/计划版本字段；source_branch/target_branch 取契约载明值；workflow_version/revision 取契约机器字段；baseline_tree={ref, tree_oid}。
- 各批 git 五项全 null、reports 三数组全空、quality_gates 全 PENDING（不得写 PASSED／NOT_REQUIRED）。
- history 有且仅有一条 INITIALIZED：timestamp＝date 实测、actor=zcode-command、description 写初始化事实、evidence＝本次实际检查的三份资料与 Tree 引用/tree_oid。

【验证 → 安装 → 复核（三步全过才算成功）】
1. 回读临时文件跑 init-verify --expect-initial：全过。
2. 不覆盖安装：ln <临时文件> state.yaml（原子，目标已存在即失败）。失败＝目标在安装瞬间出现 → 改按「已存在」处置重查；成功后删除临时文件。
3. 回读正式文件再跑 init-verify --expect-initial：全过。
任一步失败：如实报告进行到哪一步与现场状态，不虚报成功；正式文件未产生时清理本轮临时文件。

【初始化报告（会话输出，不落额外报告文件）】任务身份、五项检查逐项结论与依据、workflow_version/revision、批次清单与初始状态、正式文件路径、Tree 引用与 tree_oid、INITIALIZED 记录、两次 init-verify 结论。state.yaml 里的 INITIALIZED history 是唯一正式初始化凭证；/dispatch 独立复核实际文件，不信任本报告文字。
初始化完成即停，等用户显式调用 /dispatch；步骤间不自动串联。
````

> 模型默认（强模型）为编制建议，定稿时由用户确认。

### 4.7 既有命令修订要点（真身行号＝2026-12-28 本机文本）

- `/survey`（survey.md）：
  - L31 `state.yaml` 条目改写：不创建、不修改（D-001-R1：唯一创建者是 `/init`）；改为输出状态初值建议（批次键清单、首个可执行批次判定、初值要点）供 `/init` 核对；
  - L34 自检改写：契约/计划/决策三份资料交叉一致；目录已有 state.yaml（旧任务续做）时只读跑 `lint`，不写；
  - L37 定稿段改写：定稿只更新契约/计划状态与批准记录（含批准的资料修订号 R1）；删除「state.yaml 用 Edit 改 READY／追加 APPROVED」整段——初始化归 `/init`，本命令全程不写 state（D-001-R1）；
  - L38～L41 下一步命令改写：V2.0 任务给 `/init <任务目录>` → `/dispatch <任务目录>` → `/impl <任务目录> <批号>`；旧任务维持旧径；
  - L3 description 补「不建 state.yaml」。
- `/impl`（impl.md）：
  - L5 argument-hint 改 `<任务目录|方案路径> [批号] [补充要求]`；参数识别规则：路径下存在 `task-contract.md`＝任务目录，否则＝方案路径（旧形态）；
  - L19 护栏头括注改写：「写入者＝初始化完成后唯一维护者（D-001-R1：首次创建属 /init；本命令不首次创建、不自动初始化）」——护栏四段条文本体与「【state.yaml 写入护栏（B01 已实测通过」句首逐字不动（自检断言锚点）；
  - L27 适用判定整段改写：V2.0 任务（契约 `workflow_version: "2.0"`）state.yaml 缺失 → 停止并提示先执行 `/init`，不得自动初始化、不得降级旧流程；存在 → 先跑 `init-verify`（只读）再按运行机制执行；无字段＋旧任务证据成立 → 旧流程；无法判定 → 停下问用户；
  - L30 写入点段补一句：首次创建不在写入点内（属 `/init`），写入点其余内容不变。
- `/dispatch`（dispatch.md）：
  - L2 argument-hint 改 `<任务目录|方案路径>`；
  - L8 任务资料读取段之前插入「V2.0 门禁」块：契约机器字段判定（§3.2 判定顺序与旧任务证据标准全文写入）；`workflow_version: "2.0"` 时 state.yaml 必须存在且 `init-verify` 通过（缺 → 停止提示 `/init`；损坏/身份冲突/批次不一致/凭证缺失 → 停止不写不修）；门禁通过才进入既有逐批只读调度；段内「（D-001）」改「（D-001-R1）」。
- `/verify`、`/review`：零改动（已核真身无 state 写入表述、无五命令表述）；以 0 字节 diff 作为未改证明（B03 惯例）。

## 5. 逐文件改动清单

| # | 文件 | 改动类型 | 改动要点 | 对应冲突/验收 |
| --- | --- | --- | --- | --- |
| 1 | `docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE2_DECISIONS_v1.md` | 修订（追加，不改历史） | 头部版本 v1→v1.1 并加修订行；索引表 D-001 行状态标注「APPROVED（R1 修订，2026-12-28）」；D-001 节末追加「修订 R1」小节（背景/内容＝§3.1 矩阵/影响分析/决策依据＝用户 2026-12-28 确认交接）；原文一字不动；文末随批说明保留 | C2 |
| 2 | `docs/zcode-output/proposals/20261228_INFRA_WORKFLOW_V2_OPTIMIZATION_DESIGN_SPEC_v2.0.md` | 修订（补充记录＋最小标注） | 目录后新增「修订记录（2026-12-28）」节：新增第六标准命令 `/init`、六命令口径、D-001-R1 引用、§22.2 第一项由此落定，并列明被覆盖的旧条款位置（§1.3/§2.1/§2.2/§6/§20/§22.4）；行内最小标注：L80、L83、L96、L246、L1317 各补一句「2026-12-28 修订：见文首修订记录」；L1362 状态声明追加一条勾选项；其余正文按「历史基线描述」保留不改 | C1、C2、C6 |
| 3 | `docs/zcode-output/templates/zcode-workflow-templates-v1.0/task-contract.md` | 修订 | 头部引用块补工作流版本/修订号两行；头部后插机器识别 yaml 代码块（§4.1）；§12 批准记录补「批准的工作流版本/资料修订号」行 | C4 |
| 4 | `docs/zcode-output/templates/zcode-workflow-templates-v1.0/state.yaml` | 修订 | 头部注释改三行权限口径；task 节加 `workflow_version`/`revision`/`baseline_tree`（§4.2）；批次示例加「/init 按批准计划生成实际清单」注；`schema_version` 保持 `"1.0"` | C5 |
| 5 | `docs/zcode-output/templates/zcode-workflow-templates-v1.0/README.md` | 修订 | L5/L6 命令数与清单改六命令（含 `/init`）；L14 state.yaml 维护者改「/init 首次创建；/impl 初始化后唯一维护；其余只读」（同表 L13 `/dispatch 协调变更` 一并改为「提出建议，由 /impl 落盘」）；§4 补 `/init` 首建与失败关闭规则；§8 使用顺序改为四步启动（survey→init→dispatch→impl）；L111「五个命令」改六个；头部加修订说明行 | C3 |
| 6 | `.zcode/commands/init.md`（本地，不入库；仓库留新增 diff） | 新增 | §4.6 全文原样落盘 | 全部 |
| 7 | `.zcode/commands/survey.md`（同上） | 修订 | §4.7 survey 各点 | C6 |
| 8 | `.zcode/commands/impl.md`（同上） | 修订 | §4.7 impl 各点；B02 护栏四段本体逐字保留 | C6 |
| 9 | `.zcode/commands/dispatch.md`（同上） | 修订 | §4.7 dispatch 各点 | C7 |
| 10 | `.zcode/commands/verify.md`、`review.md`（同上） | 零改动 | 0 字节 diff＝未改证明 | — |
| 11 | `docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js`（含本机运行副本同步） | 最小扩展 | §4.3：lint 加性校验＋`init-verify` 只读子命令；diff-check/check-git 不变；保持只读 | 交接 §4.10 |
| 12 | `docs/zcode-output/evidence/state-yaml-init/tests/` | 新增 | 新版命令文本自检（命令数 6、init.md 关键词断言、survey/impl/dispatch 改动面、verify/review 0 字节、B02 护栏句逐字）、init 场景测试脚本（合成 V2.0 任务＋临时 git 仓：init-verify 正反向、初始值断言、机制脚本）、既有四套测试扩展与重跑日志、Tree 快照/不覆盖创建实测脚本与日志 | 交接 §5 |
| 13 | `docs/zcode-output/evidence/state-yaml-init/README.md` 与各轮记录 | 新增 | 按 B03 证据目录惯例：轮次子目录、diff 标签用仓库相对路径、日志如实记录 | 交接 §4.11 |
| 14 | 仓库 `AGENTS.md`（本地，永不入库）与 `docs/session-bootstrap-prompt.md`（本地） | 本地同步 | AGENTS.md §9 校验脚本行（补 init-verify）与写入者口径、§13 阶段流程补 `/init`；引导词在途段登记/移出 | 口径一致性 |

不动文件：`batch-plan.md` 模板、`decisions.md` 模板、`handoff.md` 模板、B03 证据目录全部内容（历史留痕不改写——交接 §2.2 第 6 条的「修订」落在活命令与新证据，不回改 B03 diff）、`apps/web/` 业务代码、`sync/finance-mock` 相关路径。

## 6. 分批实施与验收测试

### 6.1 批次表（一批＝一个实施对话＝一个任务分支＝一次合并）

| 批次 | 范围 | 依赖 | 模型建议 | 审查预判 |
| --- | --- | --- | --- | --- |
| B1 文档与决策基批 | 改动清单 #1～#5（全部在 docs/ 下，docs-only） | — | 强模型 | 是（ChatGPT 复审） |
| B2 工具扩展批 | #11＋既有测试扩展＋本机副本同步；AGENTS.md §9 脚本行本地同步 | B1 | 快模型 | 是 |
| B3 `/init` 落地批 | 机制实测（§4.4/§4.5 收口待技术验证）→ #6 落盘 → 隔离环境真实初始化场景 | B2 | 强模型 | 是 |
| B4 既有命令修订批 | #7～#10＋#12 自检/兼容测试＋#14 本地同步＋整任务收口 | B3 | 快模型 | 是（收口审查） |

每批推送/PR 按 AGENTS.md §2.4 docs-only 随批发布执行（本任务全部仓库改动落在 `docs/zcode-output/` 下），**合并逐次经用户授权**；每批完成后提供 Git SHA、diff、测试日志与遗留问题（交接 §6.4～§6.5）。

### 6.2 各批验收要点

- **B1**：prettier 通过；口径一致性断言（修订记录覆盖之外，全库 grep 无未标注的「五个标准命令/不新增第六」活口径残留）；泄露闸（AGENTS.md §4.1＋§4.2）退出码 0；diff 仅含清单 #1～#5。
- **B2**：既有四套测试（55/55、28/28、35/35、11/11）全绿且差分 476 组全同（锁定旧行为零变化）；新增 init-verify 正反向用例与新键 lint 用例全过；「fm-state.js 只读」断言（运行全部子命令前后工作目录与仓库状态零变化）；本机副本与证据正本 sha256 一致。
- **B3**：§4.4/§4.5 两项待技术验证完成并留证据（不过即停批报用户）；`init.md` 落盘后在**隔离临时任务目录＋临时 Git 仓库**真实执行 `/init` 全场景（交接 §6.8：不得把文档自检说成真实运行），产出初始化日志；用户 index/HEAD 零变化断言；§6.3 正向与重复/异常用例全过。
- **B4**：新版命令文本自检全过（六命令数、init.md 行为关键词、三命令改动面恰如清单、verify/review 0 字节、B02 护栏句逐字）；dispatch 新旧兼容用例全过；AGENTS.md/引导词本地同步完成；整任务收口审查发起。

### 6.3 验收用例清单（交接 §5 全量收编）

`/init` 正向：

| # | 用例 | 预期 |
| --- | --- | --- |
| P1 | 合法 V2.0 任务五项检查全过 | 正式创建成功，两次 init-verify 通过 |
| P2 | 多批次任务 | 首个可执行批次 READY、其余 PENDING，不假定 B01 |
| P3 | 初始值 | Git SHA 全 null、报告空、质量闸全 PENDING |
| P4 | history | 仅一条真实 INITIALIZED，时间/证据有效 |
| P5 | 建后复核 | 回读、双解析、lint 全过 |
| P6 | Git 隔离 | 用户 index 与分支 HEAD 未动；Tree 快照走独立 index |
| P7 | Tree 锚点 | state 记录 revision R1＋tree OID/引用 |

`/init` 重复与异常：

| # | 用例 | 预期 |
| --- | --- | --- |
| A1 | 同一合法任务重复执行 | 只读复核，文件字节不变，history 不增 |
| A2 | 五项检查任一失败 | 不创建正式状态 |
| A3 | state 已存在且有效 | 不覆盖 |
| A4 | state 已存在但损坏 | 停止并保留原件 |
| A5 | 已存在文件属其他任务/不同契约/不同批次 | 停止、不覆盖 |
| A6 | 临时文件解析失败/结构错误 | 不安装正式文件 |
| A7 | 临时文件残留后重试 | 重新核对批准资料，不盲目转正 |
| A8 | 创建与并发竞争 | 不覆盖已有目标 |
| A9 | 模拟中断、回读失败 | 如实报告，不虚报成功 |

`/dispatch` 兼容：

| # | 用例 | 预期 |
| --- | --- | --- |
| D1 | V2.0＋正确 state＋唯一 INITIALIZED | 通过只读检查 |
| D2 | V2.0 缺 state | 失败关闭，提示 `/init` |
| D3 | state 损坏/身份冲突/批次不一致/缺凭证 | 停止 |
| D4 | 旧任务无字段＋充分旧证据 | 走旧兼容路径 |
| D5 | 无字段且无法判定 | 停止并请求用户确认 |
| D6 | 未知版本 | 停止，不降级 |
| D7 | 任何路径 | 不修改状态文件 |

权限与回归：

| # | 用例 | 预期 |
| --- | --- | --- |
| X1 | `/survey` | 不创建/不修改 state |
| X2 | `/init` | 仅文件不存在时创建；存在时只读 |
| X3 | `/impl` | 不自动初始化；后续写入仍走 B02 护栏 |
| X4 | `/verify`、`/review` | 不写 state |
| X5 | `fm-state.js` | 只读；全部子命令运行零写副作用 |
| X6 | 既有测试套件 | 重跑并记录真实退出码与日志 |
| X7 | 命令文本自检 | 从「五命令」改「六命令」并含 `/init` 行为断言，不只改数字 |

### 6.4 交付物

实施报告（建议 `docs/zcode-output/reports/2026xxxx_INFRA_WORKFLOW_STATE_YAML_INIT_IMPLEMENTATION_REPORT_v1.md`，随批或末批入库）；命令改前/改后 diff 与 0 字节证明；机制实测脚本与日志；init 场景测试脚本与日志（可从仓库检出复跑）；state 写入记录（本任务自身的 state.yaml 只在 B2/B3 场景沙箱中演练，不落正式任务目录）；泄露闸记录；每批批次报告。

## 7. 风险与回滚

| 编号 | 风险 | 缓解/处置 |
| --- | --- | --- |
| R1 | §4.4/§4.5 待技术验证失败（ln 语义、update-ref 直指 tree、GC 生存期） | 均有降级路径（noclobber 备选；ref 记 null 只记 tree_oid）；降级仍不可用即停批报用户改方案，不带病前进 |
| R2 | 五项门槛是语义判断，AI 可能误判批准/冲突 | 判定依据逐项留痕（文件：行号）并写入初始化报告供用户复核；任何不确定即失败关闭 |
| R3 | 旧任务误判（该兼容的被拦、该拦截的被放行） | §3.2 可指认证据标准写入命令文本；证据不足一律停问用户；禁止时间戳/猜测判定 |
| R4 | state 模板新增字段被当作 schema 变更或旧工具误判 | 加性可选字段＋旧文件 lint 零行为差分锁定；schema 保持 1.0 的口径交 ChatGPT 复审确认 |
| R5 | 命令修订破坏 B02 已复审护栏或扩大改动面 | 护栏句逐字保留断言进自检；verify/review 0 字节 diff 证明；改动面恰如 §5 清单 |
| R6 | `.zcode/commands/` 即改即生效，修订引入缺陷会波及后续任务 | 改前快照留本地（B02 惯例）；每批自检＋场景测试后才收尾；回滚＝恢复改前快照 |
| R7 | 新入库脚本触发 SonarCloud 新问题（B03 有先例） | B2/B4 推送前自查（复用 B03 整改方法：问题清单＋差分＋加固测试）；预留整改小批 |
| R8 | 公开仓内容红线 | 全部新文件过泄露闸（AGENTS.md §4.1＋§4.2）；命令 diff 发布前核不含本机路径与内部标识（B03 自检已有此断言模式） |

回滚：PR 未合并＝关 PR 删分支即回退，对 main 零影响；已合并＝`git revert` 该合并提交（恢复文档/模板/证据/脚本），本机命令文件与 `fm-state.js` 运行副本恢复改前快照，AGENTS.md/引导词本地回改。无数据迁移、无状态文件强制变更，旧任务不受影响。

## 8. 待技术验证清单（汇总）

| # | 事项 | 验证方法 | 失败处置 |
| --- | --- | --- | --- |
| 1 | `ln` 不覆盖安装的原子性与 no-clobber 语义（含备选 noclobber 重定向对照） | 隔离实测脚本：预建目标/并发竞争/中断残留各场景，比对字节与退出码 | 换备选；均不过即停批报用户 |
| 2 | `git update-ref` 直指 tree OID 的可行性与工具兼容 | 临时仓库实测 `rev-parse`/`cat-file -t`/clone/pull 对 tree ref 的行为 | 降级：state 只记 tree_oid、ref 记 null |
| 3 | 无 ref 锚定时 tree 对象的 GC 生存期 | 临时仓库实测（触发 prune 观察对象存续） | 结论写入证据；必要时在报告中标注可追溯性降级 |
| 4 | batch-plan 批次键/依赖的正则提取锚定模板固定格式 | init 场景测试覆盖模板形态与破坏形态（解析失败须失败关闭） | 模板格式变更时须同步修订该规则（登记为耦合点） |
| 5 | 契约机器识别字段的提取规则（文首 yaml 代码块） | 同上，正反向用例锁定 | 同上 |

## 9. 交接条款对照自检

交接 §3 各决策（D-001-R1、workflow_version、五项门槛、初始值、创建/重试/失败关闭、/dispatch 新旧识别、初始化报告与四步顺序、Tree 快照最小实现）分别落于 §3.1～§3.7；交接 §4「必须完成」11 项分别落于 §5 清单 #1～#14；「明确不做」落于 §1；§5 验收标准落于 §6.3；§6 过程约束（先只读核验、读真身命令、批次实施、不虚报测试）为本方案编制过程已执行事项与实施期纪律。交接 §7 暂缓项一律未纳入设计。
