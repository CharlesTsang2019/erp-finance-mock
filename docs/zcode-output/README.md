# ZCode 文档归档（docs/zcode-output/）

本目录是本仓库统一的方案与报告归档区，存放 AI 协作开发过程中产出的方案、报告、任务包与审查记录，便于通过 GitHub 集成由外部 AI 工具（如 ChatGPT）直接读取与审查。

本目录为纯文档目录，不包含应用代码。

## 目录结构

| 目录 | 用途 |
| --- | --- |
| `reports/` | 实施报告、测试报告、审查报告 |
| `proposals/` | 各模块方案与设计提案 |
| `work-packages/` | 开发任务包与执行说明 |
| `review-records/` | AI 与人工审查记录 |
| `archive/` | 已废弃或被新版本替代的文档 |

子目录中的 `.gitkeep` 只是占位文件，用于让空目录入库，不属于文档，也不登记进索引。

## 文件命名规范

```text
YYYYMMDD_MODULE_TASK_DOCUMENT_TYPE_vVERSION.md
```

- `YYYYMMDD`：文档创建日期，如 `20261222`。
- `MODULE`：模块代号，大写，如 `FINANCE`（财务演示模块）、`INFRA`（仓库基础设施）。
- `TASK`：任务英文短名，大写并以下划线分隔，如 `VOUCHER_EXPORT`。
- `DOCUMENT_TYPE`：文档类型，大写：`SPEC`（方案／设计提案）、`REPORT`（报告）、`WORK_PACKAGE`（任务包）、`REVIEW`（审查记录）。
- `vVERSION`：版本号，整数递增，如 `v1`、`v2`。

示例：`20261222_FINANCE_VOUCHER_EXPORT_SPEC_v1.md`

## 文档状态

| 状态 | 含义 |
| --- | --- |
| `DRAFT` | 草稿，内容仍在编写或调整 |
| `REVIEWED` | 已通过审查，待批准 |
| `APPROVED` | 已定稿生效 |
| `SUPERSEDED` | 已被更高版本替代 |
| `ARCHIVED` | 已废弃或仅作历史留存 |

文档状态统一记录在 `SOURCE_INDEX.md`，不写入文件名。

## 版本管理规则

- 实质修订（影响结论、范围或步骤的改动）递增版本号并产生新文件；笔误与排版修正不升版本。
- 新版本文件放入对应内容目录；旧版本文件移动到 `archive/`，状态改为 `SUPERSEDED`。
- `SOURCE_INDEX.md` 一行对应一个文件（一个版本）；旧版本行保留，在「简要说明」中标注被哪个版本替代。

## Document ID

- 格式：`DOC-` 加三位顺序号，如 `DOC-001`、`DOC-002`。
- 全仓唯一、只增不改；文档废弃后其 ID 也不复用。
- 一个文档的每个版本共用同一个 Document ID，靠版本号区分。

## 提交与归档流程

1. 先自查内容适合公开发布（见下节「公开内容红线」）；无法确定的文件不得提交。
2. 从最新 `main` 切出独立的 docs-only 功能分支。
3. 文件按类型放入对应目录，命名符合规范。
4. 更新 `SOURCE_INDEX.md`，只登记实际存在的文件。
5. 提交（提交信息对外可读）→ 推送功能分支 → 创建目标为 `main` 的 Pull Request。
6. 合并方式只使用 **Create a merge commit**；不使用 Squash and merge、Rebase and merge，禁止 force push。
7. 合并须经仓库维护者批准；合并后 `SOURCE_INDEX.md` 即为权威索引。

## 公开内容红线

本仓库公开，任何文件归档前必须逐篇自查：

- 不含 API Key、Token、密码、私钥等任何凭证。
- 不含客户、个人或真实业务敏感数据。
- 不含真实财务记录与商业机密。
- 不含未经授权公开的内部配置与技术资料。
- 不含尚未获得公开授权的第三方受版权保护资料。

无法确定是否适合公开的内容不提交，先放在仓库外并报告。

## 索引

`SOURCE_INDEX.md` 是本目录的唯一文档索引，逐文件登记：Document ID、文件路径、模块、文档类型、版本、日期、状态与简要说明。

`README.md` 与 `SOURCE_INDEX.md` 为索引基础设施自身，不在索引中登记。
