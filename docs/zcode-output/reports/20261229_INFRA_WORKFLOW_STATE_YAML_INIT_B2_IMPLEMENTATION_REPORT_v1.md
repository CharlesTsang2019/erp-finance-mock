# state.yaml 首次初始化机制 B2：工具扩展实施与测试报告 v1

| 项 | 值 |
|---|---|
| 版本 | v1（DRAFT，待 ChatGPT 独立审查） |
| 定向整改 | 独立审查后的整改另见 `docs/zcode-output/reports/20261229_INFRA_WORKFLOW_STATE_YAML_INIT_B2_PR26_TARGETED_FIX_REPORT_v1.md`：Q-001～Q-003 已整改（提交 `daea994`、`45537de`），X-002 已定位、未解决。**本报告正文保留首轮（`37b6b88`）的状态**，§8 各行的现状以该报告为准 |
| 日期 | 2026-12-29 |
| 任务 | 实施方案 §6.1 的 B2 工具扩展批（任务名 `state-yaml-init-b2`）：`fm-state.js` 的 `lint` 加性校验、只读子命令 `init-verify`、测试扩展、本机副本同步、AGENTS.md §9 脚本行本地同步 |
| 类型 | 实施报告＋测试报告（docs-only） |
| 分支 | `feat/state-yaml-init-b2`（基线 `main`＝`5cf058e4edd404ac6e9310a9e0d03191e878e217`，PR #25＝B1 合并提交） |
| 实施提交 | `622ec2abeb0fb9a22ce5ff85e611d208cc616afb`（13 个文件，全部在 `docs/zcode-output/evidence/state-yaml-init/`）；本报告是其后的一个提交 |
| 状态 | 随分支发布为 OPEN PR，**不合并**；合并须另行授权 |
| 依据 | 用户 2026-12-29 任务书（范围、强制约束、执行流程、交付要求、停止条件）；实施方案 `docs/zcode-output/proposals/20261228_STATE_YAML_INITIALIZATION_IMPLEMENTATION_PLAN_v1.md` §4.3、§5、§6.2 |
| 范围红线 | 不实施 B3（`/init`）与 B4（既有命令修订）；不改 B03 证据目录、模板、方案文件、决策记录、SOURCE_INDEX；不动业务代码；不合并；`fm-state.js` 不获得任何写文件能力 |

## 1. 结论

1. B2 范围全部完成，没有触发任何停止条件。`fm-state.js` 在 B03 加固版上做了最小扩展（+226／−5 行）：`lint` 对 `task.workflow_version`／`task.revision`／`task.baseline_tree` 三个加性可选键做校验，不新增必填键；新增只读子命令 `init-verify`。`diff-check`、`check-git` 的代码零行改动。
2. **旧任务行为没有变**：476 组差分对两种基线都是 0 组不同；真实语料（B03 试点的真实 state 快照＋含合法新键的 V2.0 文件）15 组 0 不同。既有四套测试对新工具全绿：55/55、28/28、35/35、11/11。
3. **只读成立**：四个子命令（含 `--expect-initial`、`--repo` 与被拦下的调用）跑过之后，任务目录、临时仓库（工作树、索引、引用、对象库）与真实仓库状态逐字节零变化；源码没有写文件调用；git 子命令只有 cat-file、diff、merge-base、rev-parse 四个只读动词。
4. 新增测试 104 条断言全过。测试过程中抓到并修掉了新代码里的一个真实缺陷（§6.3）：`init-verify` 在 lint 不过时曾静默退出 0。
5. 本机运行副本与仓库证据正本 sha256 一致（`587315a452ca2c4c92b6aaa94a157ba6082656d4216d6d81288f8fcdc91cde2b`）；AGENTS.md §9 脚本行已本地同步。
6. 泄露闸 §4.2 三项（tree／history／dist）退出码均为 0。第一次跑时有一条未登记命中（§7.3），按规则处置后通过。

## 2. 基线核验（只读，2026-12-29）

| 项 | 实测 |
|---|---|
| 工作树 | 干净的 `main`，本地＝`origin/main`＝`5cf058e` |
| B1 | PR #25 已合并；改动恰为清单 #1～#5 五份文档；模板已含契约机器字段块与 state 的三个加性字段 |
| 工具 | 证据正本与本机运行副本 sha256 一致，均为 `6d0387fd87c8728e4436118579fb08c82a193b361efec718bdedefa14b626713`（364 行） |
| 改前测试基线 | 在未改动的 `main` 上实测：生命周期 55/55、P1 回归 28/28、自检 34/34（第 35 项需本地红线模式文件）、差分 476 组 0 不同、加固段 9／2（§6.2） |
| 防撞 | 远端无在途分支；引导词无同域在途任务；同机另一仓没有会话在跑 |

## 3. 实施内容

### 3.1 `lint` 的加性校验（§4.3 第 1 条）

| 键 | 存在时的要求 | 旧文件 |
|---|---|---|
| `task.workflow_version` | 字符串 `"2.0"`（不带引号的数字 `2.0` 不算） | 键不出现，不报 |
| `task.revision` | 匹配 `^R\d+$` | 同上 |
| `task.baseline_tree` | 映射，且含 `tree_oid`（40 位小写十六进制）与 `ref`（字符串或 null） | 同上 |

「存在」按**键出现**判定：显式写 null／空值也算不符（失败关闭）。新键校验挂在 task 检查的最后，旧文件不产生任何 finding，findings 顺序不变（A16 钉住）。

### 3.2 `init-verify`（§4.3 第 2 条）

`node fm-state.js init-verify <state.yaml> --task-dir <任务目录> [--repo <仓库根>] [--expect-initial]`

| 核对 | 规则 |
|---|---|
| 基座 | 先过 `dualParse`＋`lintState`；lint 有 finding 走 `INIT_VERIFY_FAIL` 逐行＋退出 1 |
| 身份 | 契约文首第一个 yaml 围栏块（双解析）里的 `workflow_version`／`task_revision` ↔ `task.workflow_version`／`task.revision`；契约「- 任务 ID：」行（须恰一行）↔ `task.id`。state 缺镜像字段按不符报 |
| 批次 | `batch-plan.md`「批次总览」表：按表头列名定位「批次」「依赖」两列；数据行批次键须形如 B01 且不重复；依赖列「无」＝无依赖，其余拆分后每个记号须是批次键。与 state 比批次键集合全等、每批依赖按集合相等 |
| 凭证 | history 里 `INITIALIZED` 恰好一条 |
| `--expect-initial` | `task.status` 为 READY；批次总览顺序里第一个依赖为空的批次 READY、其余 PENDING（不假定 B01，不存在零依赖批次即报）；各批 git 五项全 null、reports 三数组全空、quality_gates 五项全 PENDING；history 恰一条；`baseline_tree` 存在 |
| `--repo`（显式传入才做） | `tree_oid` 在仓库里存在且类型为 tree；`ref` 非 null 时须能解析到。缺失 `baseline_tree` 时给 NOTE、不算错 |

退出码沿用现有工具：0＝通过；1＝有不符（任务资料读不到、取不到、解析失败都记为核对不符，不走解析错误）；2＝state 自身解析失败或用法错误（缺 `--task-dir`）。

**只读防护（方案没写、为保证只读必须加）**：`ref` 来自被校验的文件，而 `git rev-parse` 有 `--output=<file>` 这类会写文件的选项。ref 先过形态校验（`refs/` 开头，只含字母、数字与 `/ _ . -`），不合形态直接记不符、不交给 git；`tree_oid` 已由 lint 保证是 40 位十六进制，不可能以短横开头。D41、D42 钉住。

### 3.3 取舍（方案留白处的实施决定，待 ChatGPT 复审）

| 决定 | 取舍 | 依据 |
|---|---|---|
| 「存在」的判定 | 键出现即校验，null／空值报不符 | 方案只写「存在时须为」；失败关闭 |
| `baseline_tree` 两键必填 | 是；`baseline_tree` 为 null 也报 | 模板把降级形态定为 `ref: null`（键在、值空） |
| 任务资料问题的退出码 | 记为核对不符（退出 1），不记为解析错误（退出 2） | 资料是被核对的对象；结论行逐行给原因 |
| `--expect-initial` 要求 `baseline_tree` 存在 | 是 | §4.6 组装清单与验收 P7 都要求，§3.4 的列表没列 |
| `quality_gates` 五项全 PENDING | 含 `merge_approval` | §4.6「quality_gates 全 PENDING」 |
| 表头列名定位 | 「批次」「依赖」两列按名字找，列序可变 | 仍以模板表头为锚；硬编码列号在列序调整时会静默取错 |
| 排版容差 | 任务 ID 与依赖列里的成对反引号去掉后再比；CRLF 行尾统一 | 反引号只是排版，不是歧义 |
| `ref` 只验可解析 | 不比对解析目标与 `tree_oid` | 方案字面（见 §8 Q-001） |
| 工具落点 | 新证据目录；B03 目录零改动；既有测试用参数指向新工具复跑，不复制 | 方案 §5「不动文件」 |

## 4. 修改文件清单

| 文件 | 改动 |
|---|---|
| `docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js` | 新增（B03 版的最小扩展）。完整 diff＝`docs/zcode-output/evidence/state-yaml-init/diffs/fm-state.b2.diff`：+226／−5；被删的 5 行只有头注 3 行、`parseArgs` 的选项对象与 `--repo` 分支 |
| `docs/zcode-output/evidence/state-yaml-init/tests/b2-tool-extension-test.sh` | 新增：A 新键 lint 29 条、C 正向 19 条、D 反向 50 条、E 只读断言 6 条，另 B 真实语料差分 15 组 |
| `docs/zcode-output/evidence/state-yaml-init/logs/*.txt`（6 份） | 最终版工具上的测试日志，每份首行写命令、末行写真实退出码 |
| `docs/zcode-output/evidence/state-yaml-init/logs/baseline-on-main/*.txt`（3 份） | 改前基线日志 |
| `docs/zcode-output/evidence/state-yaml-init/diffs/fm-state.b2.diff` | 工具改前→改后 diff（标签用仓库相对路径） |
| `docs/zcode-output/evidence/state-yaml-init/README.md` | 证据目录说明 |
| `docs/zcode-output/reports/20261229_INFRA_WORKFLOW_STATE_YAML_INIT_B2_IMPLEMENTATION_REPORT_v1.md` | 本报告 |

**本地、不入库**：AGENTS.md §9 校验脚本行（补 `init-verify` 与正本位置，仍是一行）；本机运行副本（内容＝新工具）；`docs/session-bootstrap-prompt.md` 在途段加本任务条目；`plans/state-yaml-init-b2/`（契约、批次计划、决策记录 D-001～D-012、state.yaml）。

**零改动**（`git diff --name-only main HEAD` 只有上述入库路径）：`apps/web/`、`.zcode/commands/`、B03 证据目录、模板目录、方案文件、决策记录、SOURCE_INDEX、泄露闸登记文件。

## 5. 工具行为对照（新能力一览）

| 输入 | 旧工具（main） | 新工具 |
|---|---|---|
| 不含新键的旧 state | `LINT_OK` | `LINT_OK`，输出逐字节相同 |
| 含合法新键的 V2.0 state | `LINT_OK`（对新键无感知） | `LINT_OK` |
| 新键取值畸形（13 种） | `LINT_OK` | `LINT_FAIL`，指明位置 |
| `init-verify` | 用法错误，退出 2 | §3.2 |

## 6. 测试执行记录与结果

全部在最终版工具（sha256 `587315a4…`）上运行；日志在 `docs/zcode-output/evidence/state-yaml-init/logs/`，每份首行是命令、末行是真实退出码。环境：Node v22.23.1，git 2.47.3。

### 6.1 结果总表

| # | 测试 | 命令（仓库根执行；`N`＝`docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js`，`B`＝`docs/zcode-output/evidence/b03-pilot-wiring/tests`） | 结果 | 退出码 | 日志 |
|---|---|---|---|---|---|
| 1 | 生命周期（既有） | `bash $B/state-lifecycle-test.sh $N <仓库根>` | 55/55 | 0 | `state-lifecycle-test.txt` |
| 2 | P1 回归（既有） | `bash $B/p1-regression-test.sh $N <仓库根>` | 28/28 | 0 | `p1-regression-test.txt` |
| 3 | 命令文本自检（既有） | `FM_STATE_JS=$N FM_REDLINE_PATTERN_FILE=<本地模式文件> bash $B/self-check.sh <本地改前快照目录> <仓库根>` | 35/35（含红线特征 0 命中） | 0 | `self-check.txt` |
| 4 | **476 组差分**，基线＝B2 改前 | `bash $B/tool-hardening-test.sh 5cf058e4edd404ac6e9310a9e0d03191e878e217 $N <仓库根>` | **476 组，输出与退出码不同 0 组** | 1（见 6.2） | `tool-hardening-diff-base-main.txt` |
| 5 | 476 组差分，基线＝脚本默认的整改前提交 | `bash $B/tool-hardening-test.sh "" $N <仓库根>` | 476 组 0 不同；加固新行为 11/11 | 0 | `tool-hardening-default-base.txt` |
| 6 | B2 新测试 | `bash docs/zcode-output/evidence/state-yaml-init/tests/b2-tool-extension-test.sh` | 104/104；真实语料差分 15 组 0 不同 | 0 | `b2-tool-extension-test.txt` |

### 6.2 关于第 4 项的退出码 1

差分脚本的 B 段末尾有一条「对照」用例，设计上拿**整改前**的旧工具复现 PATH 劫持（期望它被劫持）。把基线换成 B2 改前的 `main` 后，「旧工具」已经是整改后的版本，不会被劫持，于是该对照用例与紧跟它的痕迹断言各失败一次（`RESULT PASS=9 FAIL=2`）。改前基线日志 `baseline-on-main/tool-hardening-test.txt` 里未改动的 `main` 也是同样的 9／2，说明这不是 B2 引入的回归；B 段 11 项在新工具上的完整通过记录在第 5 项。

### 6.3 测试抓到并修掉的缺陷（新代码）

第一轮新测试 8 条失败，其中 3 条（D25／D28／D37）同根，是 `initVerify` 的真实缺陷：lint 发现问题后照抄了 `checkGit` 的 `if (findings.length) return;`——直接返回，**既无输出又退出 0**，坏文件会被当成通过。已改为走 `summary('INIT_VERIFY')`（逐行 `INIT_VERIFY_FAIL`＋退出 1），并补 D46 钉住（与本命令自己的检查无关的枚举错也必须给出结论行）。另 5 条是测试夹具自身的错误（依赖没同步、表头被一起重排、替换方式没达到「无块／无表」的意图等），工具行为本来就是对的，已改正夹具。

**连带发现（不在 B2 范围，未改，提请裁定）**：`checkGit` 在 main 上的 B03 版本里就是同样的写法——对 lint 不过的 state，`check-git` 静默退出 0、没有任何输出（本轮已实测复现）。方案要求 `check-git` 行为不变，476 组差分也把它锁成了既有行为，所以本批不动；见 §8。

### 6.4 476 组差分说明

沿用 B03 的差分方法与脚本（未改写）：68 份合成语料 × 7 组调用（lint；diff-check 两个方向；check-git 的 `--ref`＝实施提交／纯文档提交／不存在的分支／不传），新旧工具的标准输出＋标准错误＋退出码合并后逐字节比较（未捕获异常的位置信息剔除后再比）。第 4 项的旧工具取自 `5cf058e:docs/zcode-output/evidence/b03-pilot-wiring/scripts/fm-state.js`，即 B2 改前的 main；第 5 项的旧工具取自整改前提交，证明新工具在全部旧输入上与 B03 加固版逐一相同、加固行为保持。另在新测试 B 段对真实语料补了 15 组（真实快照另加一组对真实仓库、`--ref origin/main` 的 check-git，覆盖提交号真实存在的代码路径）。

## 7. 闸

### 7.1 改动文件 lint

| 项 | 结果 |
|---|---|
| ESLint | 对 `docs/` 下的脚本不适用：配置只在 `apps/web` 内，找不到配置，退出 2。B03 证据脚本同况，非本批新增 |
| Prettier | 新旧两版 `fm-state.js` 都是「不通过」，条件相同：工具沿用既有风格（长单行语句），整文件重排会把最小 diff 撑大，所以保持基线状态。`*.md` 被 `apps/web/.prettierignore` 忽略；`.sh` 无解析器 |
| `node --check`／`bash -n` | 通过 |
| Sonar 片段自查（方案 R7） | 分块送检并带探针（探针报出 2 条，证明分析真实执行）。新代码首轮 3 条轻微可维护性问题（S7781×2 全局正则替换反引号、S6582×1 可用可选链），已修；最终版新代码 0 条。shell 无离线预检，按 B03 整改后的写法核对：无单括号条件测试、函数内位置参数只用于 `local` 赋值 |

### 7.2 泄露闸（AGENTS.md §4.1＋§4.2，对实施提交 `622ec2a`）

| 项 | 结果 |
|---|---|
| §4.2 `fm-scan tree` | 354 文件，10 命中全部已登记，未登记 0，退出码 0 |
| §4.2 `fm-scan history` | 252 命中全部已登记，退出码 0 |
| §4.2 `fm-scan dist` | 6 命中全部已登记，退出码 0。扫的是 2026-12-28 的既有构建产物；本批不涉及 `apps/web`，没有重建（与 B1 同一立场，「dist 是否重建重扫」仍待用户裁定） |
| §4.1 四条 grep | 新增文件 0 命中。其余命中全部来自 main 上的既有文件（lockfile、12-24 的 D3 交付报告与 F1 修复报告里引用了泄露闸自身的模式文本），结构化扫描均已登记 |
| §4.1 全历史 grep | 3 行，全部是 D3 交付报告里描述泄露闸自身的文字；`main` 上同样是 3 行，本批没有引入 |
| §4.1 作者身份 | 本地身份 `syn167`＋本仓 GitHub 提交身份，符合预期 |
| §4.1 边界 lint | 0 行 |

### 7.3 泄露闸的一次未登记命中及处置

第一次跑 §4.2 时 tree 与 history 都是退出码 2：改前基线日志 `baseline-on-main/state-lifecycle-test.txt` 有一条未登记命中（规则 P1＝手机号形态）。核实是生命周期测试临时 git 仓库**随机生成的提交号**里恰好连续出现 11 位数字，不是手机号。按 AGENTS.md §2.1（新命中是否登记由用户定，不得自行放宽登记文件）处置：登记文件没有动；改为**不发布这个文件**——它只是补充性的原始日志（结论 55/55 已写入本报告），原始日志留在本地；分支当时尚未推送，用 amend 让它不出现在分支历史里（实施提交由 `8d714fb` 变为 `622ec2a`）。复跑后三项退出码均为 0。

本报告自身也在推送前被闸拦下两次、均在未推送状态下 amend 改正：一次是行文里写了一个内部仓库名（§4.1 全历史 grep 的禁用词，直接扫描抓到）；一次是 X-003 原样引用了 lockfile 那个已登记误报的邮箱串——它在 main 上只对 lockfile 的特定节点登记，换到本报告就是未登记命中（规则 E2），已改为描述性表述。最终对分支尖（含本报告）复跑：tree 355 文件 10 命中全部已登记、history 254 命中全部已登记、dist 6 命中全部已登记，退出码均为 0；新增文件对 §4.1 全部模式 0 命中。

## 8. 未解决问题与风险

| 编号 | 事项 | 影响 | 建议 |
|---|---|---|---|
| Q-001 | `--repo` 下是否要比对「`ref` 解析目标＝`tree_oid`」。方案 §4.3 字面只写「可解析」，本批按字面实现（D40 之外的「ref 可解析但指向别的 tree」会通过） | Tree 锚点核对强度 | 请 ChatGPT 与用户裁定；要加即一个小批（约 5 行＋2 条用例）。**已整改**：按独立审查结论改为全等核验（提交 `daea994`，见定向整改报告 §2） |
| Q-002 | init-verify 没有互核 `contract_version`／`plan_version`／分支镜像（方案 §4.3 未列） | 同上 | 同上。**已整改**（同上报告 §2） |
| Q-003 | 没有核 `INITIALIZED` 条目的 `evidence` 是否引用三份任务资料（方案 §4.3 未列） | 同上 | 同上。**已整改**（同上报告 §2） |
| Q-004 | 方案文件状态头仍是「v1 DRAFT，批准前不实施」（B1 未改） | 不影响本批：实施授权依据＝用户 2026-12-29 任务书 | 提请用户决定是否另开小批更新 |
| X-001 | **`check-git` 对 lint 不过的 state 静默退出 0、无输出**（main 上的既有行为，§6.3） | 调用方若只看退出码会把坏文件当成通过 | 不在 B2 范围（方案要求行为不变）。建议另立小批：改为 `GIT_FAIL` 逐行＋退出 1，并同步差分基线 |
| X-002 | SonarCloud 对本 PR 的门禁结果未知（方案 R7）。据 2026-12-28 的在途登记，main 自身门禁当时有未解决 43 条，均不在本批文件 | PR 可能显示门禁失败 | 推送后看 PR 页；若新报问题，按 B03 整改方法另开小批。**已定位、未解决**：质量门失败，重复率 21.0（阈值 3）；320 行重复全部来自本目录新增的 `fm-state.js` 与 B03 证据目录里旧正本的跨文件重复，消除它须改动 B03 目录，待用户裁决（见定向整改报告 §5.4） |
| X-003 | AGENTS.md §4.1「预期」段是 2026-12-22 写的，没覆盖 main 上后来登记的命中（lockfile 里 glob 节点 deprecated 字段的邮箱串现为 1 行、D3／F1 报告的模式文本） | 按原文对照会误判 | 已有同类待办（FP-05 补列）；建议一并补 |
| X-004 | §4.5 的 Tree 快照命令在任务目录位于仓库子目录时，`git update-index --add` 记录的是相对仓库根的路径，`write-tree` 得到的是含嵌套目录的根树，不是三份资料的树 | 影响 B3 的 `tree_oid` 语义 | B3 机制实测时注意（本批测试用 `--work-tree` 指向任务目录让三份资料落在树的顶层，可参考） |
| X-005 | 改前基线日志 `baseline-on-main/state-lifecycle-test.txt` 未入库（§7.3）；生命周期测试日志里的随机提交号今后仍可能偶发触发手机号规则 | 证据完整性略降；日后推日志可能再遇到 | 是否为「提交号内偶发数字串」登记误报，由用户定 |

## 9. 下一步

1. ChatGPT 从 GitHub 读取本 PR 做独立审查；重点看 §3.3 的取舍与 §8 的 Q-001～Q-003。
2. 合并须用户另行授权。
3. B3（`/init` 落地批）与 B4（既有命令修订批）另行接令；B3 开工前先看 X-004。

## 10. 证据索引

| 证据 | 位置 |
|---|---|
| 新版工具与 diff | `docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js`、`diffs/fm-state.b2.diff` |
| 测试脚本与日志 | `docs/zcode-output/evidence/state-yaml-init/tests/b2-tool-extension-test.sh`、`logs/*.txt` |
| 改前基线日志 | `docs/zcode-output/evidence/state-yaml-init/logs/baseline-on-main/*.txt` |
| 证据目录说明 | `docs/zcode-output/evidence/state-yaml-init/README.md` |
| 既有四套测试（未改写） | `docs/zcode-output/evidence/b03-pilot-wiring/tests/` |
| 实施方案 | `docs/zcode-output/proposals/20261228_STATE_YAML_INITIALIZATION_IMPLEMENTATION_PLAN_v1.md` |
| 本任务资料（本地，不入库） | `plans/state-yaml-init-b2/`：task-contract.md、batch-plan.md、decisions.md（D-001～D-012）、state.yaml |
