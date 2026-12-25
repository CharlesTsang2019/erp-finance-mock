# B01 验证原始证据（随报告 v1.1 补充发布）

对应报告：`docs/zcode-output/reports/20261225_INFRA_WORKFLOW_STAGE3_B01_YAML_L2_L4_VERIFY_v1.md`（PR #19）

## 布局说明

本目录与实验原始目录 `/tmp/b01-yaml-l2l4/` 逐文件镜像（字节级拷贝，全部 MATCH，见 `publish-sha256-compare.txt`）：

- `exp1/`～`exp4/`＝四个实验的 YAML 原件与工作副本（实验一/二共用样本 A：`exp1/state.yaml` 为原始件、`exp2/work.yaml` 为修改后件；实验三/四共用样本 B：`exp3/state.yaml` 为原始件、`exp3/work.yaml` 为修改后件、`exp4/` 三件为失败恢复实验件）
- `evidence/`＝执行日志与校验记录（文件名前缀对应实验编号）
- `scripts/`＝校验/比对脚本原件（validate.js＝js-yaml、validate2.js＝yaml@1.x、dump.js＝路径转储、pathdiff.js＝解析级差异、extract_comments.js＝注释提取）

## 本目录根下三个新增记录（原始实验中不存在，生成目的见各文件头）

| 文件 | 性质 | 说明 |
|---|---|---|
| `manifest-recheck.txt` | 对账 | 重算 32 文件 SHA256 与原记录比对；唯一差异＝manifest.txt 自身哈希条目（清单自引用＋生成瞬间半成品哈希），其余 31 条逐字节相等 |
| `parser-recheck.txt` | **补测** | 对发布副本重跑双解析器校验，显式留存退出码与版本；唯一补测内容，四项实验未重跑 |
| `publish-sha256-compare.txt` | 对照 | 发布副本 vs /tmp 原件逐文件 SHA256 对照，32/32 MATCH |

原始记录（含 `evidence/manifest.txt`）一律原样发布、一字未改。
