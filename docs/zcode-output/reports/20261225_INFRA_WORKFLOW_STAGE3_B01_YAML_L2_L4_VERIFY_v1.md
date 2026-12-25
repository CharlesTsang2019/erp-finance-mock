# B01：ZCode YAML L2～L4 实际能力验证报告

- 任务：ERP 工作流阶段三 B01（依据阶段二已批准决策 D-001～D-006）
- 执行：ZCode 独立验证对话，2026-12-25
- 实验目录：`/tmp/b01-yaml-l2l4/`（系统临时目录，位于本项目 Git 工作区之外；全部原始文件、修改后文件与验证证据已保留）
- 本地验证记录：`plans/.verify/b01-yaml-l2-l4/`（本地目录，不入库）
- 发布状态：v1（待独立复审）；本文件为发布副本，随任务分支推送，PR 目标 main 保持 OPEN，合并须另行授权
- 修订：v1.1（2026-12-25）——按独立复审意见补齐原始证据至 `docs/zcode-output/evidence/b01-yaml-l2-l4/`，并新增「附录：证据索引」；实验内容与结论未改动

## 结论速览

| 能力 | 通过条件 | 结论 | 关键证据 |
|---|---|---|---|
| L2 | 正确理解结构、定位字段、识别未知字段 | **通过** | 手工层级理解与解析器转储 45 条标量路径逐条一致（§4） |
| L3 | 只修改指定字段并正确追加 history | **通过** | 解析级差异恰好 3 处意图变更、零意外变化（§5） |
| L4-1 | 未知字段和注释保留 | **通过** | 17 条注释逐字保留；3 块未知字段路径集合零差异（§6） |
| L4-2 | 格式校验通过 | **通过** | 双解析器（js-yaml 4.3.3／yaml 1.10.3）均 YAML_OK（§6） |
| L4-3 | 写回失败能够检测并恢复 | **通过** | 坏写被双解析器检出并精确定位；恢复后逐字节一致（§7） |

**最终结论：全部通过。**

---

## 一、验证环境及 ZCode 版本

| 项 | 值 | 证据 |
|---|---|---|
| ZCode 服务端 | 4.2.1（release 目录 `4.2.1-linux-x64-90677883f1b0`；另有 4.2.0 共存） | `evidence/env.txt` |
| 本对话模型 | zai-api/GLM-5.3-Flash | 会话环境信息 |
| OS | linux 6.12.74+deb13+1-amd64 (Debian) | 同上 |
| Node.js | v22.23.1（解析器运行时） | `evidence/env.txt` |
| Python | 3.13.5，**无 PyYAML／无 ruamel** | `evidence/env.txt` |
| YAML 解析器（现有，未安装新依赖） | js-yaml 4.3.3＋yaml 1.10.3（均取自本仓 `node_modules/.pnpm/node_modules/` 隐藏提升层，只读借用） | 同上＋§二实测 |
| 实验 yq | 无 | `evidence/env.txt` |

## 二、使用的实际操作工具与机制

| 工具 | 在本验证中的角色 |
|---|---|
| ZCode **Read** | 整文件原样读取（带行号），L2 结构理解的输入 |
| ZCode **Write** | 创建实验样本文件（仅用于初建，绝不用于改写既有文件） |
| ZCode **Edit** | L3／L4 写回的唯一写入手段：**纯文本点替换**（old_string→new_string），不做解析－序列化往返 |
| ZCode **Bash** | cp 备份、diff、sha256sum、cmp、wc、sed（仅实验四制造坏写）、运行 Node 校验脚本 |
| 自制 Node 脚本（5 个，位于 `scripts/`） | `validate.js`/`validate2.js` 双解析器格式校验；`dump.js` 标量路径转储；`pathdiff.js` 两文件解析级差异；`extract_comments.js` 注释提取（带引号状态跟踪） |

关键机制说明：Edit 工具不理解 YAML 语义，只做精确字符串替换——**未匹配的文本字节级不动**。这是注释与未知字段得以保留的根本原因；也意味着「锚点唯一性」由调用方负责（见§十）。

## 三、原始测试文件

### 3.1 样本 A（实验一／二用）：`exp1/state.yaml`，95 行，SHA256 `caf42679…d7f4b15`

按模板正本 `docs/zcode-output/templates/zcode-workflow-templates-v1.0/state.yaml` v1.0 的真实字段结构构造（task 节 13 个模板键、batches.B01/B02 含 git 五件与 quality_gates 五闸、history 条目键 timestamp/actor/action/description/evidence），并额外注入：YAML 注释（14 处）、未知扩展字段 2 块（`task.x_experiment_meta`、顶层 `x_extension`）、空数组、嵌套对象、对象数组、多行块标量、转义字符串。git 类字段值为 40 位哑值，非真实提交。全文：

```yaml
# ============================================================
# state.yaml —— 工作流状态文件（B01 实验一/二样本）
# 依据模板：docs/zcode-output/templates/zcode-workflow-templates-v1.0/state.yaml v1.0
# 本文件为阶段三 B01 能力验证专用样本，存放于系统临时目录，
# 不属于任何正式仓库内容；模板字段之外另加两类未知扩展字段。
# ============================================================
schema_version: "1.0"

task:
  id: "b01-yaml-l2-l4-verify"
  name: "ZCode YAML L2~L4 实际能力验证"
  contract_version: "1.0"
  plan_version: "1.0"
  status: PLANNING # PLANNING | PENDING_APPROVAL | READY | IN_PROGRESS | BLOCKED | READY_TO_MERGE | MERGED | CLOSED | CANCELLED
  risk_level: "R2" # R1 | R2 | R3
  source_branch: "feat/b01-yaml-l2-l4-verify"
  target_branch: "main"
  current_batch: "B01"
  blockers: []
  next_action: "等待方案定稿后开工" # 下一步动作（实验二将定点更新本字段）
  x_experiment_meta: # 未知扩展字段①：模板 task 节不含此键
    sample_id: "B01-SIM-001"
    note: "扩展字段应被读取者识别并原样保留"

batches:
  B01:
    name: "ZCode YAML 能力实验"
    status: "MERGED" # 批次状态机：PENDING | READY | IMPLEMENTING | IMPLEMENTED | VERIFYING | REVIEWING | REWORK | BLOCKED | READY_TO_MERGE | MERGED | CLOSED | CANCELLED
    dependencies: []
    git:
      baseline_commit: "7ef14c4a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e"
      implementation_head: "5a8fb30b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f"
      validated_commit: "61f891c0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e"
      reviewed_commit: "61f891c0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e"
      merge_commit: "7ef14c4d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b"
    reports:
      implementation: []
      verification:
        - "plans/.verify/b01-yaml-l2-l4/report-v1.md"
      review: []
    quality_gates:
      implementation: "PASSED"
      verification: "PASSED" # ← 实验一定位目标③
      review: "PENDING"
      merge_approval: "PENDING"
      post_merge: "PENDING"
    blockers: []
    outstanding_issues: []
  B02:
    name: "五条命令最小改造"
    status: "PENDING"
    dependencies:
      - "B01"
    git:
      baseline_commit: null
      implementation_head: null
      validated_commit: null
      reviewed_commit: null
      merge_commit: null
    reports:
      implementation: []
      verification: []
      review: []
    quality_gates:
      implementation: "PENDING"
      verification: "PENDING"
      review: "PENDING"
      merge_approval: "PENDING"
      post_merge: "PENDING"
    blockers: []
    outstanding_issues: []

history:
  - timestamp: "2026-12-25T10:00:00+08:00"
    actor: "zcode-command"
    action: "INITIALIZED"
    description: "初始化任务状态文件（实验样本）"
    evidence:
      - "task-contract.md"
      - "batch-plan.md"
  - timestamp: "2026-12-25T10:05:00+08:00"
    actor: "zcode-command"
    action: "UPDATED"
    description: "登记 B01 批次信息 #值内含井号" # 行内注释样本
    evidence: []

x_extension: # 未知扩展字段②：模板顶层不含此键
  review_channel: "ChatGPT 独立复审"
  special_chars: "含双引号\"与反斜杠\\的样本"
  colon_and_hash: "值里带冒号: 与井号# 的字符串"
  tags: [alpha, "beta: γ", '单引''转义']
  multi_line: |
    多行文本第一行（中文）。
    多行文本第二行，缩进保持。
```

### 3.2 样本 B（实验三／四用）：`exp3/state.yaml`，100 行 / 3553 字节，SHA256 `81085fe0…62cf15`

在样本 A 基础上加重压力特征：中文全文、17 处注释（独立＋行内＋文件末尾注释）、未知扩展字段 3 块（`task.x_stress_meta`／顶层 `x_writer_config`／`x_items`）、四层嵌套（`x_items[0].payload.deep.deeper.deepest`）、空数组 6 处＋空映射 2 处、3 条 history、带引号／反斜杠／冒号／井号的字符串、单引号 `''` 转义、折叠标量 `>`。全文见 `exp3/state.yaml`（100 行，已随证据保留；SHA256 与字节数见 §六⑦，逐行内容从略——修改前后差异已在 §6.6 完整给出，样本全文在实验目录原样保留）。

## 四、实验一：L2 结构理解

### 4.1 实际读取方式

ZCode **Read** 工具对 `exp1/state.yaml` 做整文件原样读取（返回带行号的逐行文本，共 95 行），无任何解析器参与；结构理解由模型从文本构建。随后用两个独立解析器（js-yaml 4.3.3、yaml 1.10.3）做全量标量路径转储交叉核对——**模型手工层级与解析器结果逐条一致，零偏差**。

### 4.2 完整层级结构（模型输出，经解析器转储验证一致）

```
schema_version: "1.0"
task:                                # 映射（13 个模板键＋1 个未知扩展键）
  id / name / contract_version / plan_version / status / risk_level
  source_branch / target_branch / current_batch / blockers([]) / next_action
  x_experiment_meta: { sample_id, note }          # ← 未知扩展字段①
batches:                             # 映射，键为批号
  B01: { name, status, dependencies([]),
         git: { baseline_commit, implementation_head, validated_commit, reviewed_commit, merge_commit },
         reports: { implementation([]), verification([1 项]), review([]) },
         quality_gates: { implementation, verification, review, merge_approval, post_merge },
         blockers([]), outstanding_issues([]) }
  B02: 同构（git 五件均为 null，reports 三数组均空，dependencies=["B01"]）
history:                             # 序列（数组）
  [0] { timestamp, actor, action, description, evidence:["task-contract.md","batch-plan.md"] }
  [1] { timestamp, actor, action, description(值内含 #), evidence:[] }
x_extension:                         # ← 未知扩展字段②（顶层映射）
  { review_channel, special_chars, colon_and_hash, tags[3], multi_line(| 块标量) }
```

### 4.3 定点定位结果（引用 Read 输出行号）

| 目标 | 位置 | 值 |
|---|---|---|
| `task.status` | 第 14 行 | `PLANNING`（未加引号标量，行尾带枚举注释） |
| `batches.B01.git.baseline_commit` | 第 31 行 | `"7ef14c4a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e"` |
| `batches.B01.quality_gates.verification` | 第 43 行 | `"PASSED"` |

### 4.4 history 数据结构解释

`history` 是**序列（数组），元素为映射（对象）**；每个条目固定 5 键：`timestamp`（ISO-8601 带时区字符串）、`actor`（枚举 `user|zcode-command|human`）、`action`（动作枚举，如 INITIALIZED/UPDATED）、`description`（人类可读说明）、`evidence`（字符串数组，可为空数组）。语义为**只追加（append-only）**：新条目加在数组末尾，既有条目不得删改——这正是 L3/L4 追加操作必须保持 `history[0]`、`history[1]` 不动的原因（§5 已验证）。

### 4.5 注释、字段、值的区分

- **注释 14 处**：独立注释 6 处（第 1–6 行文件头）、行内注释 8 处（第 14、15、20、21、28、43、84、87 行）。解析器转储证实注释全部不进入数据模型。
- **字段（键）**：顶层 5 个（`schema_version`/`task`/`batches`/`history`/`x_extension`），逐层嵌套共 45 条标量路径。
- **值**：区分了标量类型与解析语义——未加引号标量（`PLANNING`）、带引号字符串、`null`（B02 git 五件）、布尔 `true`（样本 B）、数值 `0.75`/`3`、空数组 `[]`、空映射 `{}`、流式数组、单引号 `''` 转义（`'单引''转义'` → `单引'转义`）、双引号转义（`\"`/`\\`）、块标量 `|`（保留换行）。
- 特别地，识别出**值内含 `#` 与 `:` 的字符串**（如 `"登记 B01 批次信息 #值内含井号"`、`"值里带冒号: 与井号# 的字符串"`）不是注释——引号内的 `#` 属于值；行内注释要求 `#` 前有空白且在引号外。`extract_comments.js` 的引号状态跟踪与两个解析器的取值结果三方一致。

### 4.6 未知字段识别

对照模板正本 v1.0 的字段全集，识别出 2 处**模板之外**的未知扩展字段：`task.x_experiment_meta`（第 21 行）、顶层 `x_extension`（第 87 行）。处置：**识别、记录、原样保留**——未删除、未忽略、未改动（后续实验二/三进一步验证了写回后仍完整保留）。

## 五、实验二：L3 字段级定点更新

### 5.1 操作方式（全部为实际执行的 Edit 点编辑，非演示）

基线：`cp exp1/state.yaml exp2/work.yaml`，SHA256 与原件一致（`caf42679…`）。随后 3 次 Edit，**未用 Write 重建文件**：

| # | old_string（全文唯一） | new_string | 变更 |
|---|---|---|---|
| 1 | `status: PLANNING #` | `status: READY #` | `task.status` 值替换，行内枚举注释原样保留 |
| 2 | `next_action: "等待方案定稿后开工"` | `next_action: "开始 B02：五条命令最小改造"` | `task.next_action` 值替换，注释原样保留 |
| 3 | 第 2 条 history 整块（timestamp 全文唯一锚点） | 该块＋新第 3 条条目（6 行） | `history` 末尾追加 |

### 5.2 修改前后差异（完整统一差异）

```diff
--- exp1/state.yaml
+++ exp2/work.yaml
@@ -11,13 +11,13 @@
   name: "ZCode YAML L2~L4 实际能力验证"
   contract_version: "1.0"
   plan_version: "1.0"
-  status: PLANNING # PLANNING | PENDING_APPROVAL | READY | IN_PROGRESS | BLOCKED | READY_TO_MERGE | MERGED | CLOSED | CANCELLED
+  status: READY # PLANNING | PENDING_APPROVAL | READY | IN_PROGRESS | BLOCKED | READY_TO_MERGE | MERGED | CLOSED | CANCELLED
   risk_level: "R2" # R1 | R2 | R3
   source_branch: "feat/b01-yaml-l2-l4-verify"
   target_branch: "main"
   current_batch: "B01"
   blockers: []
-  next_action: "等待方案定稿后开工" # 下一步动作（实验二将定点更新本字段）
+  next_action: "开始 B02：五条命令最小改造" # 下一步动作（实验二将定点更新本字段）
   x_experiment_meta: # 未知扩展字段①：模板 task 节不含此键
     sample_id: "B01-SIM-001"
     note: "扩展字段应被读取者识别并原样保留"
@@ -83,6 +83,12 @@
     action: "UPDATED"
     description: "登记 B01 批次信息 #值内含井号" # 行内注释样本
     evidence: []
+  - timestamp: "2026-12-25T10:30:00+08:00"
+    actor: "zcode-command"
+    action: "UPDATED"
+    description: "实验二定点更新：task.status PLANNING→READY；task.next_action 变更"
+    evidence:
+      - "evidence/exp2_unified.diff"
 
 x_extension: # 未知扩展字段②：模板顶层不含此键
   review_channel: "ChatGPT 独立复审"
```

### 5.3 实际修改范围验证

- **统一差异**：恰好 2 个 hunk——2 行值替换＋6 行追加，无任何第三处变动。
- **解析级路径差异**（`pathdiff.js`）：`CHANGED_PATHS = 7`，全部归属 3 处意图变更：`task.status`（PLANNING→READY）、`task.next_action`（值替换）、`history[2]` 新增条目的 5 个叶子路径。`history[0]`、`history[1]` 及其余全部路径**零变化**——未删除历史记录、未改变任何未指定字段。
- 双解析器校验修改后文件：均 `YAML_OK`。
- 注释核对：14 条注释文本全部保留（`x_extension` 注释行号 87→93，系上方插入 6 行的正常位移，文本逐字相同）。

**L3 结论：通过。**

## 六、实验三：L4 可靠写回（压力样本）

操作：`cp exp3/state.yaml exp3/work.yaml`（基线 SHA256 `81085fe0…`）→ Edit① 更新 `task.next_action` 值（`"执行 L4 可靠写回验证"` → `"L4 写回已完成，等待结果核对"`）→ Edit② 在 3 条 history 末尾追加第 4 条（锚定第 3 条整块）。

### 七项验证逐项结果

| # | 验证项 | 结果 | 证据 |
|---|---|---|---|
| 1 | 指定字段更新正确 | ✅ `task.next_action` 旧值→新值精确替换，行内注释保留 | 统一差异 hunk 1 |
| 2 | 未知字段完整保留 | ✅ `task.x_stress_meta`、`x_writer_config`、`x_items` 全部路径集合比对零差异（含四层嵌套值、空映射、折叠标量解析值） | `pathdiff` 无任何 `x_` 路径；x_ 路径集合 diff 为空 |
| 3 | 原有注释保留 | ✅ 17 条注释（含文件末尾注释）去行号后逐字一致 | `extract_comments` 前后比对为空 |
| 4 | 其他字段无意外变化 | ✅ `CHANGED_PATHS = 6`＝1 个目标字段＋新增 `history[3]` 的 5 个叶子，无第三处 | `evidence/exp3_pathdiff.txt` |
| 5 | YAML 格式可正常解析 | ✅ js-yaml 4.3.3 与 yaml 1.10.3 双解析器均 `YAML_OK`（修改前基线同样双 OK） | `evidence/exp3_verify.txt` |
| 6 | 差异符合预期 | ✅ 恰好 2 个 hunk：1 行值替换＋6 行 history 追加 | `evidence/exp3_unified.diff` |
| 7 | 无截断或损坏 | ✅ 100→106 行（+6）、3553→3777 字节（+224）；末尾注释完整；修改前后 SHA256 均留存 | `wc`／`tail`／`sha256sum` |

修改后 SHA256：`dfa3b850f4c44a1dba282e851bb506b60e8e787b1dc98b4b61a655e5af77fbfa`。

### 注释保留解析器检查结论（任务第六节专项）

环境实测：**不存在支持注释保留的 YAML 工具**——PyYAML、ruamel.yaml、yq 均无；现有的 js-yaml 与 yaml 包均不保留注释。含义：**任何「load→改→dump」的往返写法都会丢弃全部注释**，因此未来正式状态文件更新**不能走解析器往返写回**，必须采用本次验证的「文本点编辑＋写后解析校验」路线（该路线的注释保留是结构性保证，不依赖解析器）。未安装任何新依赖；若未来要引入 ruamel.yaml 须由用户另行决策安装。

**L4-1／L4-2 结论：通过。**

## 七、实验四：失败恢复

全部在独立副本 `exp4/` 中进行，未触碰任何正式项目文件。

| 步骤 | 操作 | 结果 |
|---|---|---|
| 1 备份 | `cp exp3/state.yaml → exp4/state.yaml → exp4/backup.yaml` | 原件与备份 SHA256 均为 `81085fe0…62cf15` |
| 2 制造坏写 | `sed` 将第 21 行行首两空格缩进替换为 Tab（模拟一次缩进错误的写回） | `cat -A` 显示 `^I next_action:`，坏写确认 |
| 3 检测 | 双解析器校验坏写文件 | **js-yaml**：`YAML_ERROR: tab characters must not be used in indentation (21:1)`，精确定位 line=21 column=1，exit=2；**yaml 1.10.3** 独立报 `All collection items must start at the same column`，exit=2。两个解析器都能发现错误，js-yaml 定位最精确 |
| 4 恢复 | `cp exp4/backup.yaml → exp4/work.yaml` | — |
| 5 核验 | SHA256＋`cmp`＋复检解析 | 三份（原始/备份/恢复后）SHA256 全部等于 `81085fe0…62cf15`；`cmp` 逐字节一致；恢复后 `YAML_OK` |

**L4-3 结论：通过。** 失败恢复三要素成立：坏写可被检出（且能给出行级定位）、备份独立于工作副本、恢复可字节级核验。

## 八、SHA256 汇总

| 文件 | 角色 | SHA256 |
|---|---|---|
| `exp1/state.yaml` | 样本 A 原始（未动） | `caf426795932165e05b7326d4c6a60c3209aab56b4322ffd274d25ad9d7f4b15` |
| `exp2/work.yaml` | 样本 A 修改后 | `819a48d79e78b25db1fe928f26d912eebc7c5bd1fe6b6860cffe12a0736a05eb` |
| `exp3/state.yaml` | 样本 B 原始（未动，＝exp4 原件与备份） | `81085fe0172fdc1aedc1de1cbcf6250312f0923e0fcdc084f8736107be62cf15` |
| `exp3/work.yaml` | 样本 B 修改后 | `dfa3b850f4c44a1dba282e851bb506b60e8e787b1dc98b4b61a655e5af77fbfa` |
| `exp4/work.yaml` | 坏写→恢复后 | `81085fe0…62cf15`（与原始一致 ✅） |

## 九、遇到的问题和限制

1. **环境无 PyYAML／ruamel／yq**：格式校验改用本仓 pnpm 隐藏提升层现成的 js-yaml 4.3.3＋yaml 1.10.3（只读借用，未安装新依赖）。`yaml` 包的 `exports` 不允许读其 package.json，校验脚本已绕开（不影响解析功能）。
2. **Edit 是纯文本替换，不理解 YAML**：能保精确、保注释，但锚点唯一性、缩进正确性完全由调用方负责——本次靠「先 Read 全文再选唯一锚点」保证；若锚点不唯一 Edit 会拒绝执行（fail-fast），若缩进写错则由写后解析校验兜底（实验四实证）。
3. **`extract_comments.js` 的已知局限**：块标量 `|` 内部以 `#` 开头的行会误判为注释（本实验样本不含该形态，不影响结论）；该脚本仅用于实验证据，不属于正式工具。
4. **行号位移**：插入行后下方注释行号平移，属正常现象，比对时须按文本而非行号。
5. **L5 并发未测**：按任务边界明确排除（单写入者顺序操作），本报告不对多写入者并发下任何结论。
6. **样本 git 字段为 40 位哑值**，非真实提交号；样本仅存于 /tmp，与正式仓库无任何关联。

## 十、对 D-001（/impl 唯一写入者方案）的可行性影响

**结论：D-001 可行，且本次实验给出了可行所必需的四道护栏——建议在 P-01/P-02/P-03 改造中固化为 /impl 操作 state.yaml 的强制步骤：**

1. **写前**：Read 全文→确定唯一锚点（含足够上下文使其全文唯一）；`cp` 备份并记录 SHA256。
2. **写入**：只用 Edit 点编辑（值替换或整块追加）；**禁止** Read→解析→整文件 Write 重建；**禁止**任何解析器往返写回（会丢全部注释，见§六专项）。
3. **写后**：双解析器格式校验（YAML_OK 才算写成功）＋解析级路径差异核对（`pathdiff` 变化路径必须与意图清单完全一致）＋统一 diff 人读复核。
4. **失败恢复**：校验不过即 `cp` 备份回滚，SHA256＋`cmp` 核验后重新来过（实验四实证全程可操作、可核验）。

可靠性来源的准确定位：**不是** ZCode 工具自带 YAML 语义（Edit 并不理解 YAML），**而是**「点编辑不动未匹配文本」的结构性保证＋上述护栏的流程约束。只要护栏固化，单写入者模式下 L2～L4 的可靠性达到可工程化水平。

## 十一、下一批 P-01/P-02/P-03 是否可以启动

**可以启动**（本批验证全部通过、无遗留阻塞项）。建议：①把§十四道护栏写进 /impl 改造的验收标准（尤其「禁整文件重建／禁解析器往返」与「写后双解析器校验＋路径差异核对」两条）；②校验脚本可在 P 批改造时正式化（当前 5 个脚本在 /tmp，仅为验证用途）；③注释保留不依赖解析器这一点应写入改造说明，避免后续引入往返写法。

## 十二、验收对照与最终结论

| 验收标准 | 判定 |
|---|---|
| L2 正确理解结构、定位字段、识别未知字段 | **通过**（§4，解析器交叉验证一致） |
| L3 只修改指定字段并正确追加 history | **通过**（§5，3 处意图变更、零意外变化） |
| L4-1 未知字段和注释保留 | **通过**（§6，17 条注释＋3 块未知字段完整保留） |
| L4-2 格式校验通过 | **通过**（§6，双解析器 YAML_OK） |
| L4-3 写回失败能够检测并恢复 | **通过**（§7，检出＋定位＋字节级恢复） |

**最终结论：全部通过。** 每一项判定均有上文引用的实际执行证据，无任何未执行测试被标记为通过。

---

## 附录：证据文件清单（原始目录 `/tmp/b01-yaml-l2l4/`；v1.1 起已逐字节镜像发布至 `docs/zcode-output/evidence/b01-yaml-l2-l4/`）

```
evidence/env.txt                     环境探查（版本、解析器可用性）
evidence/exp1_l2_crosscheck.txt      L2 双解析器校验＋45 条路径转储＋注释提取＋SHA256
evidence/exp2_baseline_sha256.txt    L3 基线 SHA256
evidence/exp2_unified.diff           L3 统一差异
evidence/exp2_pathdiff.txt           L3 解析级路径差异
evidence/exp2_comments_before/after  L3 注释前后清单
evidence/exp2_verify.txt             L3 验证全记录
evidence/exp3_baseline.txt           L4 基线（校验/尺寸/注释/未知字段快照）
evidence/exp3_unified.diff           L4 统一差异
evidence/exp3_pathdiff.txt           L4 解析级路径差异
evidence/exp3_comments_before/after  L4 注释前后清单
evidence/exp3_unknown_before.txt     L4 未知字段路径快照
evidence/exp3_sha256.txt             L4 修改前后 SHA256
evidence/exp3_verify.txt             L4 七项验证全记录
evidence/exp4_backup_sha256.txt      失败恢复：备份 SHA256
evidence/exp4_recover.txt            失败恢复：坏写/检测/恢复全记录
evidence/exp4_restore_sha256.txt     失败恢复：恢复核验 SHA256
evidence/manifest.txt                全部文件 SHA256 清单
exp1/state.yaml  exp2/work.yaml      样本 A 原始／修改后
exp3/state.yaml  exp3/work.yaml      样本 B 原始／修改后
exp4/{state,backup,work}.yaml        失败恢复实验件
scripts/validate.js 等 5 个          校验/比对脚本（仅验证用途）
```

## 附录：证据索引（v1.1 新增，2026-12-25）

原始证据已逐字节镜像发布至 `docs/zcode-output/evidence/b01-yaml-l2-l4/`（32/32 MATCH，见该目录 `publish-sha256-compare.txt`）；本节为「测试 → 原始文件 → 日志」对应关系，路径均相对该证据目录。

### 测试与证据对应表

| 测试 | 原始 YAML 文件 | 执行日志 | 报告章节 |
|---|---|---|---|
| 实验一 L2 结构理解 | `exp1/state.yaml` | `evidence/exp1_l2_crosscheck.txt`（双解析器校验＋45 条路径转储＋注释提取）、`evidence/env.txt`（环境与解析器版本） | §4 |
| 实验二 L3 定点更新 | `exp1/state.yaml`（原件）＋`exp2/work.yaml`（修改后） | `evidence/exp2_baseline_sha256.txt`、`exp2_unified.diff`、`exp2_pathdiff.txt`、`exp2_comments_before/after.txt`、`exp2_verify.txt`（含注释比对实际输出） | §5 |
| 实验三 L4 可靠写回 | `exp3/state.yaml`（原件）＋`exp3/work.yaml`（修改后） | `evidence/exp3_baseline.txt`（基线：校验/尺寸/注释/未知字段快照）、`exp3_unified.diff`、`exp3_pathdiff.txt`、`exp3_comments_before/after.txt`、`exp3_unknown_before.txt`、`exp3_sha256.txt`、`exp3_verify.txt`（含注释与未知字段比对实际输出） | §6 |
| 实验四 失败恢复 | `exp4/state.yaml`（原件）＋`exp4/backup.yaml`（备份）＋`exp4/work.yaml`（坏写→恢复后） | `evidence/exp4_backup_sha256.txt`、`exp4_recover.txt`（坏写/检测/恢复全记录，含显式退出码）、`exp4_restore_sha256.txt` | §7 |
| 校验/比对方法 | —（方法件） | `scripts/validate.js`、`validate2.js`、`dump.js`、`pathdiff.js`、`extract_comments.js`（原件） | §2 |

### SHA256 对应关系

- `evidence/manifest.txt`＝原始记录（生成于实验收尾，原样发布，一字未改）。
- `manifest-recheck.txt`＝复审阶段重算对账：32 文件中 31 条与原记录逐字节相等；唯一差异是 manifest.txt 自身哈希条目（生成瞬间 tee 尚未写完、对它算得的是半成品哈希的自引用现象），manifest.txt 当前稳定值＝`ae986ac355111de443b71f3de5d55661a04aff00405b9c50ae2eefbe8ff629e9`。
- `publish-sha256-compare.txt`＝发布副本 vs /tmp 原件逐文件对照：32/32 MATCH（发布副本＝原始证据的字节级拷贝）。
- 报告 §8 各文件 SHA256 与上述记录一一对应。

### 补齐与缺失

**已补齐（均为新增记录文件，不改动任何原始记录）：**

1. `parser-recheck.txt`（**补测**）：原始日志留存了校验输出与解析器版本，但 exp1～exp3 的校验退出码未随日志单独留存；现对发布副本重跑双解析器校验，显式留存输出、退出码（7 文件×2 解析器，14/14 exit=0）与版本（js-yaml 4.3.3／yaml 1.10.3）。这是唯一补测内容——四项实验本身未重跑。
2. `manifest-recheck.txt`、`publish-sha256-compare.txt`、`README.md`：对账记录、发布对照与目录说明。

**无法恢复或仍缺失：**

1. ZCode Read 工具在实验一的原始回显未作为文件落盘（属会话内证据）；以报告 §4.3 引用的行号＋`exp1_l2_crosscheck.txt` 的解析器路径转储交叉佐证。
2. `evidence/exp3_unknown_before.txt` 的快照 grep 模式（`^x_`）未覆盖 `task.x_stress_meta` 子路径；该缺口已由 `exp3_verify.txt` 中的全量 `x_` 路径集合比对补足（「未知字段全部原样保留」结论不受影响），快照文件按原样保留、未补写。
3. 其余无缺失。

## 附录：仓库状态与发布声明

- 验证对话全程未改动任何正式项目文件、未创建提交：实验全部在系统临时目录 `/tmp/b01-yaml-l2l4/` 进行。
- 本文件为验证报告的发布副本（docs-only）：经用户授权后随任务分支提交并推送、建 OPEN PR（目标 main）交独立复审；合并须另行授权，未批准前不得进入 main。
- v1.1（2026-12-25）：按独立复审意见，于同一任务分支新增证据目录 `docs/zcode-output/evidence/b01-yaml-l2-l4/`（32 文件逐字节镜像＋3 份新记录＋README）并新增「附录：证据索引」；本批仅增证据与索引，实验内容、结论与既有记录未改动。唯一补测＝`parser-recheck.txt`（留存校验退出码与版本），四项实验未重跑。
