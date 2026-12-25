# B02：五条 ZCode 命令最小改造报告

- 任务：ERP 工作流阶段三 B02（依据阶段二已批准决策 D-001～D-006 与 B01 已验证结论；实施授权＝用户任务提示词「直接开始 B02 实施」）
- 执行：ZCode 实施对话，2026-12-25
- 基线：`main`＝`4dbbab3`（PR #19 合并提交，已核验在 origin/main 历史中；B01 报告 v1.1＋证据目录均在基线内）
- 任务分支：`feat/b02-command-minimal-retrofit`（自基线切出；docs-only，命令文件本体不入库）
- 发布状态：v1（DRAFT，待 ChatGPT 独立复审）；PR 目标 main 保持 OPEN，合并须另行授权
- 改造对象：`.zcode/commands/` 下 `impl.md`／`review.md`／`verify.md`／`dispatch.md`（`survey.md` 判定不改）。命令文件是仓库本地文件（`.git/info/exclude` 排除，不入库），其全文 Diff 以证据形式随本报告发布

## 结论速览

| 项 | 内容 | 实现位置 | 状态 |
|---|---|---|---|
| P-01 | 验证/审查结果绑定实际 Git SHA（target_commit） | verify.md（开工记录＋报告必填字段）、review.md（开工记录＋报告字段） | 已实现；形式示例已验证（§六） |
| P-02 | 审查报告落盘持久化（SHA/结论/问题/证据/复审记录） | review.md（第 4 条落盘＋复审轮次持久化） | 已实现；形式示例已验证（§六） |
| P-03 | 同批次多次验证保留完整历史、区分当前有效与历史失效 | verify.md（-r<N> 防覆盖命名＋STALE 判定规则） | 已实现；形式示例已验证（§六） |
| YAML 护栏 | B01 已验证的安全写入步骤落入 /impl | impl.md（【state.yaml 写入护栏】整节） | 文本已实现；护栏能力已由 B01 实测（引用其证据）；端到端随试点验证＝尚未验证 |
| 证据失效闭环 | /dispatch 核对证据有效性（D-003 从严默认＋白名单） | dispatch.md（第 1 条）、verify.md／review.md（白名单口径） | 已实现；形式示例已验证（§六） |

## 一、开工前检查（任务第二节六项前置）

| # | 检查项 | 结果 |
|---|---|---|
| 1 | 获取最新远端 main | `git fetch origin` 完成，工作树 `## main...origin/main` 无偏差 |
| 2 | PR #19 合并提交在 main 历史中 | `git merge-base --is-ancestor 4dbbab3 origin/main` 通过；origin/main HEAD＝`4dbbab3` 即该合并提交 |
| 3 | B01 报告/证据/收尾文件已入 main | `git ls-tree origin/main` 核对：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B01_YAML_L2_L4_VERIFY_v1.md`＋`docs/zcode-output/evidence/b01-yaml-l2-l4/` 全目录在案 |
| 4 | 记录基线 SHA | 短号 `4dbbab3`（完整号＝PR #19 合并提交，main 历史可查；不落 40 位全号，避免泄露闸 P1 手机号规则误报——11 位连续数字段） |
| 5 | 工作区干净 | `git status -sb`＝干净 main |
| 6 | 从基线建独立工作分支 | `git switch -c feat/b02-command-minimal-retrofit`（基点＝基线 SHA） |

## 二、改造前后文件清单与实际 Diff

| 文件 | 改造前 | 改造后 | +行 | −行 | 改动要点 |
|---|---|---|---|---|---|
| `.zcode/commands/verify.md` | 30 行 | 32 行 | 5 | 3 | P-01 开工记录 target_commit；报告节加必填字段、-r<N> 防覆盖命名、当前有效/历史失效判定；复验句补轮次规则 |
| `.zcode/commands/review.md` | 26 行 | 27 行 | 6 | 4 | P-02 报告落盘（review-<批号>-r<N>.md）＋target_commit 字段＋复审轮次持久化；采信闸白名单口径对齐 D-003；头部只读口径注明落盘例外 |
| `.zcode/commands/impl.md` | 26 行 | 33 行 | 6 | 0 | 新增【state.yaml 写入护栏】整节（B01 步骤原样落地，见 §五） |
| `.zcode/commands/dispatch.md` | 21 行 | 21 行 | 1 | 1 | 第 1 条补证据有效性核对（STALE 处置＋白名单豁免留痕，停下等用户） |
| `.zcode/commands/survey.md` | 32 行 | 32 行 | 0 | 0 | 未改（cmp 逐字节一致） |

- 完整 unified diff（5 份，survey 为 0 字节空文件＝未改）：`docs/zcode-output/evidence/b02-command-retrofit/diffs/`
- 全部改动为「插入新规则/扩展既有句」，未删除或改写任何既有规则条目；五文件 frontmatter（description/argument-hint）未动；未新增第六条命令
- /survey 判定不改的理由：调研产出方案（设计事实源），不产出验证/审查证据；P-01/02/03 与 D-001～D-006 在调研侧无触点，且方案「实施路由」已含「定稿基点 = main 提交号」（survey 侧既有 SHA 绑定），无可改之必要（符合「如无必要，不强行修改」约束）

## 三、P-01／P-02／P-03 实现说明

### P-01 Git SHA 绑定

- 需求：实施、验证、审查结果必须绑定实际 Git SHA，禁止将旧 SHA 的验证或审查结果用于新提交。
- 实现：
  - verify.md 开工前第 2 条：栈检查通过后「记录被验提交号 target_commit：`git rev-parse HEAD`（未合并批次＝任务分支尖，已合并批次＝main 尖）」，并声明「本报告结论只对该提交有效」。
  - verify.md 报告节：target_commit 为报告必填字段（字段名与模板 `reports/verification/verification-report-template.md` 的同名必填字段一致；模板本体未改）。
  - review.md 第 1 条：开工记录审查目标 target_commit（未合并分支＝`git rev-parse <分支>` 分支尖；已合并范围＝止提交号）；第 4 条报告格式加入该必填字段（与模板 `reports/review/review-report-template.md` 同名字段对齐）。
  - 实施侧绑定沿用既有机制（impl 闸证据表的「提交号」列＋「跑完闸后又改了代码的，受影响的闸重跑」），本批未改动该段。

### P-02 审查报告落盘

- 需求：正式审查结论生成持久化报告，记录目标 SHA、结论、问题、证据及复审记录；正式报告与过程产物分开归档。
- 实现：
  - review.md 第 4 条：审查报告同时写进方案目录 `.verify/<任务名>/review-<批号>-r<N>.md`（首审 r1、复审 r2/r3 顺延，绝不覆盖上一轮；复审前先读上一轮报告核对轮次与未清必改项）。落盘文件是正式审查结论的持久载体，对话丢失后以它为准。
  - 复审条：复审产出新一轮报告文件（r<N+1>，绑定返工后新 target_commit），上一轮保留不改——复审记录随之持久化并天然形成轮次历史。
  - 正式报告与过程产物分开归档：按 D-005 分流——正式交付版脱敏后走 `docs/zcode-output/review-records/`（或 reports/）入库（经 AGENTS.md §2.4 发布流程，发布动作不在只读审查对话内做）；过程性产物留 `.verify/` 不入库。两层均在命令文本中写明。

### P-03 复验历史

- 需求：同批次允许多次验证，每次绑定当次 SHA，保留完整历史，明确区分当前有效结果与历史失效结果。
- 实现（verify.md 报告节＋复验句）：
  - 命名防覆盖：首轮 `page-<批号>.md`；同批第 N 轮（含复验）另存 `page-<批号>-r<N>.md`（N 从 2 起），绝不覆盖已有文件；r≥2 报告头部注明「本报告替代 page-<批号>.md 或上一轮报告（其 target_commit=<旧 SHA>）」。
  - 历史固定：报告落盘后即固定，事后不回改；旧报告＝历史结果，不删不改，完整历史可追溯。
  - 有效性判定：只有 target_commit＝当前 HEAD、或与当前 HEAD 只差纯文档提交（*.md／plans／docs，D-003 白名单）的报告算当前有效；否则一律 STALE（历史失效），不得当作当前结论引用。豁免沿用须留痕（理由＋涉及文件＋批准者）。
  - 复验＝新一轮验证：重新记录 target_commit、按 -r<N> 另存，不覆盖不改旧报告。

### 证据失效的跨命令闭环（D-003 落地，超出 P-01/02/03 字面的最小补充）

- verify.md/review.md 写入统一口径：当前有效＝target_commit 等于当前 HEAD 或只差纯文档提交（白名单），否则 STALE；豁免留痕三要素（理由＋涉及文件清单＋批准者）。
- dispatch.md 第 1 条：调度核对上一批完成报告时同步核对证据有效性，不满足白名单即按 STALE 处置，给「重跑／豁免沿用」推荐，停下等用户，不自行判定沿用。
- 依据：阶段二 v2.1 报告 §7.1 规则 6（/dispatch 安排下一批与判完成前检查证据有效性）＋ D-003（从严默认＋白名单＋强制留痕）。

## 四、D-001～D-006 遵循情况

| 决策 | 遵循方式 |
|---|---|
| D-001（state.yaml 唯一写入者＝/impl，方案 B） | impl.md 护栏节头注明「写入者＝本命令唯一，/verify／/review／/dispatch 不写 state.yaml」；verify/review/dispatch 改动均无任何 state.yaml 写入动作，结论一律以报告文件＋结论行为准（补记机制属试点接入范围，本批未实现，见 §八） |
| D-002（双文件体系分域裁决） | 本批不涉 state.yaml/task-contract 实体（试点未启动），无冲突场景；命令文本未引入新的权威关系声明 |
| D-003（证据失效＝从严默认＋白名单＋强制留痕） | 白名单初期仅一条（只差纯文档提交：*.md／plans／docs）在 verify/review/dispatch 三处统一表述；留痕三要素（理由＋涉及文件清单＋批准者）写死在命令文本；依赖类判断仍交 /dispatch 提示用户裁决，无自动化依赖分析 |
| D-004（机制级并发保护缓建） | 未实现任何文件锁/写前比对等并发保护机制（约束「不实施机制级多写入者并发保护」）；护栏以单写入者纪律为前提 |
| D-005（证据归档按报告性质分流） | review.md 写明两层：落盘 `.verify/`（本地持久化，过程层）＋正式交付版按 §2.4 发布入 review-records/reports（Git 版本化层）；团队共享层未涉及（暂不建设）；本报告自身即按 §2.4 随批发布 |
| D-006（模板目录映射两步走＋试点节奏） | 本批＝试点节奏第②步（P-01/02/03 最小改造，不依赖 YAML）；未动模板 V1.0 结构/字段（仅命令文本引用其 target_commit 字段名）；未创建 plans/<任务名>/ 子目录（属第③步试点任务范围） |

## 五、YAML 安全写入护栏（/impl）

护栏整节新增于 impl.md【实施】与【验证】之间，逐条对照 B01 已实测步骤：

| 护栏条目（impl.md 新文本） | B01 对应实验/结论 | B01 证据 |
|---|---|---|
| 写前完整 Read 全文，禁止只看片段 | §2「Edit 不理解 YAML 语义……锚点唯一性由调用方负责」；§十 限制 2（先 Read 全文再选唯一锚点） | 报告 §五 5.1 |
| 锚点全文唯一（Edit 拒绝不唯一＝fail-fast，不绕过） | §十：锚点不唯一 Edit 拒绝执行（fail-fast）；缩进错误由写后解析兜底（实验四实证） | exp4 |
| `cp` 独立备份＋sha256sum 记录原件与备份（一致才动笔） | 实验四步骤 1（备份独立于工作副本，SHA256 全等） | evidence/exp4_backup_sha256.txt |
| 只用 Edit 定点修改；已有 state.yaml 禁止解析后整文件序列化回写 | 实验二/三操作方式「全部为实际执行的 Edit 点编辑，未用 Write 重建文件」；未匹配文本字节级不动＝注释与未知字段保留的根本原因 | exp2_unified.diff、exp3_unified.diff |
| 注释与未知扩展字段原样保留、history 只追加不篡改 | 实验三验证项 2（x_ 路径零差异）与项 4（CHANGED_PATHS＝目标变更，history 未删除未改动） | evidence/exp3_pathdiff.txt |
| 写后①双解析器 YAML_OK（js-yaml＋yaml，B01 实证脚本路径） | L4-2 通过（双解析器均 YAML_OK；坏写被双解析器检出并行级定位） | evidence/exp2_verify.txt、exp3_verify.txt、scripts/ |
| 写后②解析级路径差异比对（多出第三处即坏写） | 实验二 5.3（CHANGED_PATHS=7 全部归属意图变更）、实验三验证项 4 | evidence/exp2_pathdiff.txt、exp3_pathdiff.txt |
| 写后③Unified Diff 人工复核（未指定字段/注释/未知字段零变化） | 实验二 5.2／实验三 §6.6 完整统一差异复核 | exp2_unified.diff、exp3_unified.diff |
| 写后④行数/字节数核对无截断 | 实验三验证项 7（100→106 行、3553→3777 字节，末尾注释完整） | wc/tail/sha256sum 记录 |
| 失败恢复：备份回写＋SHA256 相等＋cmp 逐字节＋复检解析，修不好即停 | 实验四全流程（坏写检出→恢复→三份 SHA256 全等＋cmp 一致＋YAML_OK），L4-3 通过 | evidence/exp4_recover.txt、exp4_restore_sha256.txt |
| 校验未全部通过不得声称「已写入/已更新」 | B01 报告最终结论的纪律化表述 | 报告 §结论速览 |

状态口径：护栏文本已落地 /impl；护栏各步骤的能力已由 B01 实测通过（证据在 main）；「按护栏文本端到端执行一次真实 state.yaml 写入」属试点任务（D-006 节奏第③步），本批未做＝尚未验证。

## 六、实际示例（临时仓演示，真实 SHA）

演示环境：`/tmp/b02-demo`（一次性 Git 仓，位于本项目工作区之外，收尾即弃）；演示脚本与原始日志在本地 `plans/b02-command-minimal-retrofit/`（不入库），产物副本随证据目录发布。演示提交（真实完整 SHA，均为该临时仓 SHA）：

| 提交 | 内容 | SHA |
|---|---|---|
| A | 基线代码 v1 | `f3fbd59acce57a3aa1146f1546ef77243fb7259f` |
| B | 纯文档（README） | `d42f66d06c6152fbbd44361d3e8211b2401c7df3` |
| C | 代码变更 v2 | `63436d5d0782ee3ac38e34ec7d0fcfe24fc92bdd` |
| D | 按审查意见返工 | `e4a29c30b269f9e1c433a213a1ff033a24c2e947` |
| E | 纯文档（NOTES，最终 HEAD） | `a1173f8170160bcdc1b710d92c89896525e8582c` |

四类机制示例（产物见证据目录 `demo/`）：

1. **SHA 绑定（P-01）**：`page-B1.md` 绑 target_commit＝SHA_A；`page-B1-r2.md` 绑 SHA_C；`review-B1-r1.md` 绑 SHA_C；`review-B1-r2.md` 绑 SHA_D。每份报告只声明对自身 target_commit 的结论。
2. **证据失效（D-003）**：代码提交 C 后，`stale-mark-B1-r1.md` 判定 r1 验证证据 STALE（间隔含 app.txt 代码变更，不满足白名单）；原 page-B1.md 未回改。
3. **审查报告落盘（P-02）**：`review-B1-r1.md`（结论＝有条件通过，必改项 F1，需复审）→ 返工提交 D → `review-B1-r2.md`（复审，结论＝通过，替代 r1，绑定新 SHA）；轮次以落盘文件计数。
4. **同批次重复验证（P-03）**：r1 与 r2 两份验证报告并存（命名防覆盖），r2 头部注明替代关系；终态 `validity-final.md` 判定表：review-B1-r2 到 HEAD=SHA_E 只差纯文档提交 → **当前有效**（白名单豁免，留痕在本表）；page-B1-r2 间隔含代码提交 → STALE（需第 3 轮）；r1 两份＝历史。另有 `whitelist-exempt-B.md`＝步骤 2 时点的白名单豁免留痕样例（理由＋涉及文件清单＋批准者）。

## 七、自动检查与人工检查结果

- **自动检查**：36 项断言全部 PASS，exit=0（逐项清单见证据 `self-check.txt`；脚本为本地 `plans/b02-command-minimal-retrofit/self-check.sh`）。覆盖：四文件各新规则的标志性文本、survey 与改造前 cmp 逐字节一致、命令数量＝5、五文件 frontmatter 未动。
- **泄露闸（自动）**：§4.1 四条原始 grep＋全历史 grep＋作者身份＋边界 lint——命中全部为已登记误报（lockfile FP-01～03、D3 报告自述行 FP-06～08、F1 报告 FP-05、G2 系列），无未登记命中；§4.2 扫描经三轮迭代：①首跑 1 处未登记 P1＝本报告 §一 落的 40 位完整基线 SHA 内含 11 位连续数字段（形态同手机号，原串此处不落），改短号 `4dbbab3` 后 amend；②登记提交首版又添 2 处未登记（G2＝§十 的 PR 完整链接，归属＝本仓自身；P1＝上一条描述误报时落的 11 位原串）——改 PR 为相对写法、数字段断开表述；③终态：tree 与 history 扫描 untriaged=0 全绿（绑定本提交）。②所述已推历史的 2 处命中经用户裁定登记为误报 FP-09（G2＝本仓 PR 链接，豁免串取扫描器 group(1)＝owner/repo）与 FP-10（P1＝公开提交号十六进制子段），豁免范围均精确到「该文件×该串」；相关文档的统一清理待工作流项目完成后一并安排。
- **人工检查**：四份 diff 逐块复核（§二表）；五文件全文复读一遍确认上下文通顺、无自相矛盾；演示产物逐份核对 SHA 与判定逻辑。
- **代码闸说明**：本批无代码改动（命令文件不入库，docs-only 分支只含报告与证据），`pnpm tsc`／lint／单测基线不受影响，未重跑；docs md 不跑 prettier（仓库既有约定）。

## 八、状态区分

| 状态 | 内容 |
|---|---|
| 已实现＋已验证（形式验证） | verify/review/dispatch 命令文本改造；self-check 36/36；临时仓四机制演示全过（真实 SHA 与落盘文件） |
| 已实现（文本）；能力已验证（B01） | /impl YAML 护栏——文本已落地，步骤能力已由 B01 实测，端到端真实写入未做 |
| 已实现，待真实任务行为验证 | 五命令在真实 /verify／/review／/impl／/dispatch 会话中的实际执行效果（下个真实任务自然覆盖；属 D-006 节奏第③步试点观察项） |
| 尚未实现（明确不在本批范围） | state.yaml/task-contract 试点接入（D-001 补记机制、D-002 分域裁决的实体落地）；plans/<任务名>/ 子目录映射；机制级并发保护（D-004 缓建）；豁免白名单扩充；B03 及全面接入 |

## 九、遗留与风险

1. AGENTS.md §13「页面验证」段写的报告路径仍是首轮命名 `page-<批号>.md`：与新规则兼容（首轮同名、复验加轮次后缀），未改 AGENTS.md（避免超出授权范围）；如需对齐表述可随下次 AGENTS.md 维护批次处理。
2. `.zcode/commands/` 不入库：改造对本地即时生效；对外（ChatGPT）以本报告§二清单＋证据目录 diffs/ 的全文 Diff 为准——两者一致性由 self-check「标志性文本断言」与 diff 文件本身保证。
3. /review 落盘文件在本地排除目录：跨机器/跨成员可见性依赖 §2.4 发布动作（D-005 第三层暂不建设，与决策一致）；若审查对话只落盘未发布，正式结论的 Git 版本化归档尚未发生——命令文本已要求报告里给用户发布提示行。
4. 演示仓的说明：演示提交 C/D 用 `git add .` 将当时已生成的报告 md 一并带入提交，故个别间隔文件清单含报告文件本身；不影响任何判定结论（判定依据＝间隔是否含代码文件），判定表按实际 diff 内容撰写。
5. SOURCE_INDEX 未登记本报告（登记须用户授权，沿既有先例）；模板 V1.0、AGENTS.md、既有正式文档均未改动。

## 十、发布登记

| 项 | 值 |
|---|---|
| 仓库 | CharlesTsang2019/erp-finance-mock（公开演示仓） |
| 分支 | feat/b02-command-minimal-retrofit（docs-only，自基线 4dbbab3 切出；报告＋证据发布提交＝`6fa2759`） |
| 报告 | docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B02_COMMAND_MINIMAL_RETROFIT_v1.md（v1，DRAFT） |
| 证据 | docs/zcode-output/evidence/b02-command-retrofit/（diffs×5＋demo×8＋self-check.txt＋manifest.txt＋publish-sha256-compare.txt，清单与 SHA256 见该目录 README/manifest） |
| PR | PR #20（目标 main，OPEN 不合并；等待 ChatGPT 独立复审，合并须另行授权） |
| 一致性核验 | 已完成：17/17 文件本地 blob ↔ origin 分支 blob 全部一致（逐文件记录见证据 `publish-sha256-compare.txt`） |
