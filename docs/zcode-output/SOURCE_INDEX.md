# SOURCE_INDEX — 文档索引

本文件是 `docs/zcode-output/` 的唯一文档索引，逐文件登记，**只登记实际存在的文件**。

- Document ID：`DOC-` 加三位顺序号，全仓唯一、只增不复用；同一文档的各版本共用同一 ID。
- 路径以仓库根为起点的相对路径书写。
- 日期取文件名中的 `YYYYMMDD`。
- 状态取值与含义见同目录 `README.md`；旧版本被替代后状态改为 `SUPERSEDED`，替代关系写入「简要说明」。
- 登记规则、命名规范与归档流程详见同目录 `README.md`。

| Document ID | 文件路径 | 模块 | 文档类型 | 版本 | 日期 | 状态 | 简要说明 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DOC-001 | docs/zcode-output/proposals/20261222_FINANCE_PROCESS_PLAN_SPEC_v1.md | FINANCE | SPEC | v1 | 20261222 | DRAFT | 原型实施流程方案 V1.0（含原始 12 日计划：12 个工作日排期 D1～D12，2026-12-18 编制）；脱敏公开版，无书面批准记录故标 DRAFT。关联工作包：D1～D12 排期 |
| DOC-002 | docs/zcode-output/proposals/20261222_FINANCE_MASTER_PLAN_SPEC_v1.md | FINANCE | SPEC | v1 | 20261222 | DRAFT | 总体规划：协同开发总方案 V1.0 全文＋修订补充 V1.1 合并归档（补充与 V1.0 同效力，冲突以补充为准）；脱敏公开版，原状态待定稿。关联工作包：总体规划（B1～D7 阶段骨架） |
| DOC-003 | docs/zcode-output/proposals/20261222_FINANCE_REQUIREMENTS_SPEC_v1.md | FINANCE | SPEC | v1 | 20261222 | APPROVED | 需求设计方案 v1.0（**批准对象即本文件**：2026-12-06 用户审查确认定稿，文件头注为证；其衍生的正式需求文档 v1 为另一文件、内部讨论稿，未归档，不在本批准表述内）；脱敏公开版（人员姓名已替换为岗位代称／「姓名略」）。关联工作包：全部（设计方案基线） |
| DOC-004 | docs/zcode-output/archive/20261219_FINANCE_B2_WORK_PACKAGE_v1.md | FINANCE | WORK_PACKAGE | v1 | 20261219 | SUPERSEDED | B2 工作包 V1.0（结构化略写版：头注＋背景＋决策表保留，内部执行章节略）；被同 ID v3 替代。关联工作包：B2 |
| DOC-004 | docs/zcode-output/archive/20261221_FINANCE_B2_WORK_PACKAGE_v2.md | FINANCE | WORK_PACKAGE | v2 | 20261221 | SUPERSEDED | B2 工作包 V1.1（二轮审查修订；结构化略写版）；被同 ID v3 替代。关联工作包：B2 |
| DOC-004 | docs/zcode-output/work-packages/20261222_FINANCE_B2_WORK_PACKAGE_v3.md | FINANCE | WORK_PACKAGE | v3 | 20261222 | DRAFT | B2 工作包现行版（V1.2 内容之**公开脱敏版，非逐字全文**：纯内部执行细节整段显式省略〔…略〕；附件 A＝仓库状态检查报告、附件 B＝同步方案调整建议 A-1～A-12 含于其中并适用同一省略口径；第三轮整体审查返修后待最终定稿）。关联工作包：B2 |
| DOC-005 | docs/zcode-output/review-records/20261222_FINANCE_B2_REVIEW_v1.md | FINANCE | REVIEW | v1 | 20261222 | DRAFT | B2 方案三轮整体审查记录（脱敏公开版，内部执行细节略）。关联工作包：B2 |
| DOC-006 | docs/zcode-output/review-records/20261222_FINANCE_B1_VERIFY_REPORT_v1.md | FINANCE | REPORT | v1 | 20261222 | ARCHIVED | b1 批次页面验证报告（2026-12-18 实测：V1～V9＋H1～H3；V4＝新建凭证「新增分录行」清空已填内容缺陷的证据记录）；脱敏公开版。关联工作包：V4 |
| DOC-007 | docs/zcode-output/reports/20261222_FINANCE_GITHUB_STATE_REPORT_v1.md | FINANCE | REPORT | v1 | 20261222 | ARCHIVED | GitHub 仓库当前代码状态盘点（2026-12-22 时点快照，B2 工作包输入）；脱敏公开版。关联工作包：B2 |
| DOC-008 | docs/zcode-output/reports/20261222_FINANCE_B2A_DELIVERY_REPORT_v1.md | FINANCE | REPORT | v1 | 20261222 | ARCHIVED | B2-2A（独立项目壳）剩余验收与最终交付报告；脱敏公开版。关联工作包：B2 |
| DOC-009 | docs/zcode-output/reports/20261222_FINANCE_ARCHIVE_REPORT_v1.md | FINANCE | REPORT | v1 | 20261222 | DRAFT | 本批次（历史资料归档与索引建立）归档报告：清单、版本关系、脱敏口径、工作包完整度、缺失与待确认事项 |
| DOC-010 | docs/zcode-output/reports/20261223_INFRA_A0_ENVIRONMENT_CHECK_REPORT_v1.md | INFRA | REPORT | v1 | 20261223 | DRAFT | A0 阶段 A 环境检查报告（2026-12-23 只读实测：main 状态、docs/zcode-output 承担力、工具与能力结论、PR 权限三分法与 main 保护；T1/T2 网页核对列为补充待确认项）；认证与权限配置细节不公开。关联工作包：A0 阶段 B |

（`README.md` 与 `SOURCE_INDEX.md` 为索引基础设施，不登记；子目录 `.gitkeep` 为占位文件，不登记。）

> **版本形态说明**：2026-12-22 财务历史资料归档批次文件（DOC-001～DOC-009，含 DOC-003）均为**脱敏公开版**——确定性替换内部标识与人员姓名＋对纯内部执行细节做显式省略（〔…略〕），**均非逐字全文**；省略口径与替换规则见 DOC-009 §四。各文件中涉及 MIT 许可证的表述已加「公开版注」：MIT 仅为 2026-12-18 内部拟定方向，截至 2026-12-22 权利人书面授权未完成，本仓无 LICENSE 文件、README「许可证」一节为「待授权」，MIT 未生效。
