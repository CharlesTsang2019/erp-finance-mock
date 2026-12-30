# state.yaml 首次初始化机制 B2 工具扩展批：证据目录

> 任务：实施方案 `docs/zcode-output/proposals/20261228_STATE_YAML_INITIALIZATION_IMPLEMENTATION_PLAN_v1.md` §6.1 的 B2（#11＋既有测试扩展＋本机副本同步；AGENTS.md §9 脚本行本地同步）。
> 实施报告：`docs/zcode-output/reports/20261229_INFRA_WORKFLOW_STATE_YAML_INIT_B2_IMPLEMENTATION_REPORT_v1.md`。
> 基线：`main`＝`5cf058e4edd404ac6e9310a9e0d03191e878e217`（PR #25，B1 合并后）。本目录是校验脚本自 B2 起的入库正本；`b03-pilot-wiring/` 里的旧副本已删除（消除新代码重复，见定向整改报告 §5.5），删除前的脚本留在 git 历史。
> 定向整改（独立审查 Q-001～Q-003）：在首轮实施之上加严 `init-verify`，见 `docs/zcode-output/reports/20261229_INFRA_WORKFLOW_STATE_YAML_INIT_B2_PR26_TARGETED_FIX_REPORT_v1.md` 与本目录 `diffs/*.b2-rectify.diff`。

## 说明

- B2 只扩展校验脚本 `fm-state.js`：`lint` 对三个加性可选键做校验，新增只读子命令 `init-verify`；`diff-check`、`check-git` 的代码零行改动，对不含新键的旧文件 lint 行为零变化。
- 定向整改只改 `init-verify` 的核对（Tree 引用与 `tree_oid` 全等、契约／计划版本与目标分支、`INITIALIZED` 证据三项）；`lint`、`diff-check`、`check-git` 仍零改动，工具仍然只读。
- 工具完全只读：不写任何文件，git 只用四个只读子命令。
- 全部测试可从仓库检出直接复跑（默认参数不带任何本机路径）。Node ≥ 22；解析器从仓库的 pnpm 隐藏提升层借用。

```bash
bash docs/zcode-output/evidence/state-yaml-init/tests/b2-tool-extension-test.sh                       # B2 新测试
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/state-lifecycle-test.sh docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js   # 既有四套，参数指向新工具
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/p1-regression-test.sh docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/tool-hardening-test.sh 5cf058e4edd404ac6e9310a9e0d03191e878e217 docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js   # 476 组差分，基线＝B2 改前
bash docs/zcode-output/evidence/b03-pilot-wiring/tests/tool-hardening-test.sh "" docs/zcode-output/evidence/state-yaml-init/scripts/fm-state.js                                        # 476 组差分，基线＝整改前
```

既有四套测试沿用 B03 目录的原脚本，没有复制；它们的默认工具路径、头注与环境提示已改为指向新正本，用例与断言未改（定向整改报告 §5.6）：`state-lifecycle-test.sh`、`p1-regression-test.sh`、`tool-hardening-test.sh` 不传参数时默认取新正本，也接受工具路径作参数；`self-check.sh` 用环境变量 `FM_STATE_JS` 指定工具，未提供时同样默认取新正本（它另需本地的改前快照目录与红线模式文件，见「未入库」节）。

## 文件清单

| 文件 | 内容 |
| --- | --- |
| `scripts/fm-state.js` | state.yaml 只读校验工具（lint／diff-check／check-git／init-verify）。B2 在 B03 加固版上最小扩展：+226／−5 行，改前 sha256 `6d0387fd…`、改后 `587315a4…`。定向整改再 +100／−14 行（只动 `init-verify` 与头注），改后 sha256 `5ec4e2da…` |
| `diffs/fm-state.b2.diff` | 工具 B2 改前→改后的完整 diff（标签用仓库相对路径） |
| `diffs/fm-state.b2-rectify.diff` | 工具定向整改前→整改后的完整 diff（首轮分支提交 `37b6b88` → 整改后）：+100／−14。被删的 14 行只有头注、段注释与被改写函数的签名／接线，`lint`／`diff-check`／`check-git` 的逻辑行零删除 |
| `diffs/b2-tool-extension-test.b2-rectify.diff` | 测试脚本定向整改前→整改后的完整 diff：+182／−0（夹具按模板补「对应契约版本」一行、新增 F 段与头注） |
| `tests/b2-tool-extension-test.sh` | B2 测试，共 172 条断言。首轮 104 条：A 新键 lint 29 条（A01～A16，含旧工具对照）；C `init-verify` 正向 19 条（C01～C14）；D 反向 50 条（D01～D47）；E 只读断言 6 条；另 B 真实语料差分 15 组（B03 试点的真实 state 快照＋含合法新键的 V2.0 文件，每份 7 组，真实快照另加一组对真实仓库的 check-git）。定向整改新增 F 段 68 条（F01～F47 及条数／结论行断言） |
| `logs/b2-tool-extension-test.txt` | 上一项的日志：172/172，差分 15 组 0 不同，退出码 0 |
| `logs/state-lifecycle-test.txt` | 既有生命周期测试对准新工具：55/55，退出码 0（定向整改后重跑，下同） |
| `logs/p1-regression-test.txt` | 既有 P1 回归测试对准新工具：28/28，退出码 0 |
| `logs/self-check.txt` | 既有命令文本自检对准新工具：35/35（含红线特征 0 命中），退出码 0 |
| `logs/tool-hardening-diff-base-main.txt` | 476 组差分，基线＝B2 改前的 `main`：输出与退出码不同 0 组。**脚本退出码是 1**，原因见下 |
| `logs/tool-hardening-default-base.txt` | 476 组差分，基线＝脚本默认的整改前提交：不同 0 组，加固新行为 11/11，退出码 0 |
| `logs/baseline-on-main/*.txt` | 改前基线：2026-12-29 在未做任何改动的 `main` 上实测同一批脚本的日志——P1 回归 28/28、命令文本自检 34/34（未提供红线模式文件，第 35 项跳过）、差分 476 组 0 不同（加固段 9／2，原因同上）。生命周期的改前日志（55/55，退出码 0）没有入库：临时仓库随机生成的提交号里恰好出现 11 位连续数字，触发了泄露闸的手机号规则，属未登记命中；原始日志只留在本地，登记文件未改动 |

关于 `tool-hardening-diff-base-main.txt` 的退出码 1：差分测试脚本的 B 段末尾有一条「对照」用例，设计上拿**整改前**的旧工具复现 PATH 劫持（期望它被劫持）。把基线换成 B2 改前的 `main` 后，「旧工具」已经是整改后的版本，不会被劫持，于是该对照用例与紧跟它的痕迹断言各失败一次（`RESULT PASS=9 FAIL=2`）。`baseline-on-main/tool-hardening-test.txt` 里未改动的 `main` 也是同样的 9／2，说明这不是 B2 引入的回归；B 段的 11 项在新工具上的完整通过记录在 `tool-hardening-default-base.txt`。

## 本批测试钉下的事实

- 新键 lint：键不出现＝旧文件，不报；出现即校验形态，显式写 null／空值也报（失败关闭）。旧工具对全部畸形新键文件都是 `LINT_OK`，证明这是新增行为而非回归。
- 差分：68 份合成语料 × 7 组调用（476 组）对两种基线都是 0 不同；真实语料 15 组 0 不同。
- `init-verify`：lint 不过的 state 走 `INIT_VERIFY_FAIL` 逐行＋退出 1（D25、D28、D37、D46）；任务资料读不到、取不到、解析失败都记为核对不符（退出 1），不是解析错误；state 自身解析失败才是退出 2。
- 只读：四个子命令（含 `--expect-initial`、`--repo` 与被拦下的调用）跑过之后，任务目录、临时仓库（工作树、索引、引用、对象库）与真实仓库状态逐字节零变化；源码无写文件调用；git 子命令只有 cat-file、diff、merge-base、rev-parse；选项注入形态的 ref（`--output=<文件>`、`-h`）在形态校验处被拦下，不落到 git，目标文件不存在（D41、D42）。

## 定向整改钉下的事实（F 段）

- Tree 引用（Q-001）：`ref` 非 null 时，`git rev-parse --verify --quiet <ref>^{tree}` 的结果须与 `tree_oid` 全等。引用直指 tree（实施方案的做法）、经提交／带注解标签／符号引用间接锚定，只要最终 tree 相同就通过；指向别的 tree、指向分支、指向 blob 都拦下。`ref` 为 null 的降级形态只验 `tree_oid`，不解析引用；`tree_oid` 不存在时引用一致性照样核，两条都报。
- 版本与分支（Q-002）：只按模板的规范字段行取值比对，不全文搜索。契约文首引用块「> 契约版本：」、计划「- 计划版本：」「- 对应契约版本：」须恰好一行且非空；契约「- 目标分支：」至多一行，取分支名记号（到首个空白或括号为止）与 `task.target_branch` 全等，该行不存在则不核。契约模板没有源分支字段，`task.source_branch` 不核。正文别处出现的分支名不参与判定。
- 初始化证据（Q-003）：`INITIALIZED` 那条的 `evidence` 须含 `task-contract.md`、`batch-plan.md`、`decisions.md`，每项须恰为文件名（成对反引号只是排版）且文件在任务目录里；写成路径不算。其余条目只须非空。别的 history 条目的 `evidence` 不受检。
- 测试有效性用变异验证：逐项关掉三处新校验，对应用例分别变红 6、13、17 条，无关用例保持通过。

## 未入库、只在本地的东西

本机运行副本（AGENTS.md「项目参数」登记的那一份，与本目录 `scripts/fm-state.js` sha256 一致）、AGENTS.md §9 脚本行的本地同步、会话引导词在途段登记、本任务的 `plans/<任务名>/` 任务资料目录（契约、批次计划、决策记录、state.yaml）、`self-check.sh` 需要的改前快照目录与红线模式文件、Sonar 片段自查的对话内记录。
