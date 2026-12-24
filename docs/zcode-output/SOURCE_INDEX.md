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
| DOC-010 | docs/zcode-output/archive/20261223_INFRA_A0_ENVIRONMENT_CHECK_REPORT_v1.md | INFRA | REPORT | v1 | 20261223 | SUPERSEDED | A0 阶段 A 环境检查报告（2026-12-23 只读实测：main 状态、docs/zcode-output 承担力、工具与能力结论、PR 权限三分法与 main 保护；T1/T2 网页核对列为补充待确认项）；认证与权限配置细节不公开。关联工作包：A0 阶段 B；被同 ID v2 替代。引入提交：46d84ab |
| DOC-010 | docs/zcode-output/reports/20261223_INFRA_A0_ENVIRONMENT_CHECK_REPORT_v2.md | INFRA | REPORT | v2 | 20261223 | DRAFT | A0 阶段 A 环境检查报告 v2（复审退回修订候选：机器侧合并开通的实质性结论变化按复审意见由 v1 就地改写规范为换版换文件；第二轮复审修正 §8 与 §6 结论矛盾、对齐 PR 权限三分法；第三轮复审收窄 §8 服务端合并方式配置表述；T1/T2 保持待核对；认证与权限配置细节不公开）。引入提交：9cb2b89 |
| DOC-011 | docs/zcode-output/templates/20261223_INFRA_IMPLEMENTATION_PLAN_TEMPLATE_v1.md | INFRA | TEMPLATE | v1 | 20261223 | DRAFT | 实施方案标准模板（背景目标／范围／基线／步骤／授权清单／验证与回滚）。引入提交：65db6f8 |
| DOC-012 | docs/zcode-output/templates/20261223_INFRA_EXECUTION_REPORT_TEMPLATE_v1.md | INFRA | TEMPLATE | v1 | 20261223 | DRAFT | 执行报告标准模板（摘要／改动清单／验证结果／方案偏差／遗留／待审核事项）。引入提交：65db6f8 |
| DOC-013 | docs/zcode-output/templates/20261223_INFRA_REVIEW_OPINION_TEMPLATE_v1.md | INFRA | TEMPLATE | v1 | 20261223 | DRAFT | 审核意见标准模板（审核对象与哈希／主要发现／结论三选一／后续处理；结论由实际审核方填写）。引入提交：65db6f8 |
| DOC-014 | docs/zcode-output/templates/20261223_INFRA_REVISION_DIFF_TEMPLATE_v1.md | INFRA | TEMPLATE | v1 | 20261223 | DRAFT | 修订差异标准模板（修订事项表／版本沿革／零改动声明；换版换文件、旧版保留）。引入提交：65db6f8 |
| DOC-015 | docs/zcode-output/templates/20261223_INFRA_HANDOFF_REPORT_TEMPLATE_v1.md | INFRA | TEMPLATE | v1 | 20261223 | DRAFT | 交接报告标准模板（交付物／关键入口／验证摘要／待接收方验证／授权边界）。引入提交：65db6f8 |
| DOC-016 | docs/zcode-output/archive/20261223_INFRA_A0_SHARED_CHANNEL_REPORT_v1.md | INFRA | REPORT | v1 | 20261223 | SUPERSEDED | A0 共享通道正式实施报告（目录与规范复核、模板五件建档、DOC-010 落库、验证结果、方案偏差与遗留；含向外部 AI 交接的待验证清单）；被同 ID v2 替代。引入提交：ebb1ee4 |
| DOC-016 | docs/zcode-output/reports/20261223_INFRA_A0_SHARED_CHANNEL_REPORT_v2.md | INFRA | REPORT | v2 | 20261223 | DRAFT | A0 共享通道正式实施报告 v2（复审退回修订候选：机器侧合并能力开通（2026-12-23 起，PR #6/#7 合并经钉死命令实际完成）由 v1 就地改写规范为换版换文件；未执行与未完成的验证项如实保留待验证标记；凭据细节不公开）。引入提交：aca462f |
| DOC-017 | docs/zcode-output/archive/20261223_INFRA_A0_B4_FINAL_REPORT_v1.md | INFRA | REPORT | v1 | 20261223 | SUPERSEDED | A0 阶段 B4 终态确认报告（B4 原定义已由 PR #5/#6 实施完毕的认定与证据：OP 逐项对照、哈希复算、方案偏差、遗留与阶段 B 验收对照；不重复实施，供 ChatGPT 复审 DOC-010～017 输入）；被同 ID v2 替代。引入提交：2ccb00b |
| DOC-017 | docs/zcode-output/reports/20261223_INFRA_A0_B4_FINAL_REPORT_v2.md | INFRA | REPORT | v2 | 20261223 | DRAFT | A0 阶段 B4 终态确认报告 v2（复审退回修订候选：完成声明附加条件性边界——OP-04 为条件性授权事项、待维护者裁定且不计入完成认定，阶段 B 整体验收不提前认定完成；第二轮复审将旧版移 archive/ 改为强制要求；不重复实施，供 ChatGPT 复审 DOC-010～017 输入）。引入提交：7d6ccd0 |
| DOC-018 | docs/zcode-output/archive/20261224_FINANCE_D1_PAGE_MAPPING_REPORT_v1.md | FINANCE | REPORT | v1 | 20261224 | SUPERSEDED | D1 需求拆解与项目盘点交付物 O-01《页面清单与需求映射表》（候选 v1）：需求 v1 一期 43 个功能点（F-1-01～F-7-06）到 37 个原型菜单页（P-01～P-37）的逐页映射，含建设状态（已有 1／需扩展 1／待建设 35）、优先级（P0×17/P1×12/P2×8）、Mock 接入位置、A～E 分类（复用 B2 十四项核对结果）与排期缺口 4＋1 项；本仓专写公开版（无内部标识）。关联工作包：D1；被同 ID v2 替代。引入提交：b06810c |
| DOC-018 | docs/zcode-output/reports/20261224_FINANCE_D1_PAGE_MAPPING_REPORT_v2.md | FINANCE | REPORT | v2 | 20261224 | DRAFT | O-01 v2（ChatGPT 审查意见最后定向修订）：交付状态精确化（v1 已推送分支 feat/d1-docs-publish＝b06810c、GitHub 分支可读、未合并 main）；优先级统计修正为 P0×19/P1×12/P2×6（v1 汇总数字错计、表行无误）；排期缺口定性拆分＝页面 4 项（P-06/P-09/P-30/P-34，D2 建议批次与简化版/静态/裁剪决策入口）＋业务动作 1 项（F-4-03 列入 D2/D8 决策并补演示验收要求）；V4 维持未修复定性并明确 D2 须定修复批次/验证标准/草稿编辑影响面；原始 D3～D11 计划保持历史基准。关联工作包：D1。引入提交：128b7a0 |
| DOC-019 | docs/zcode-output/archive/20261224_FINANCE_D1_DELIVERY_REPORT_v1.md | FINANCE | REPORT | v1 | 20261224 | SUPERSEDED | D1 交付报告：O-01 路径、需求条目与页面映射数量（43/43 覆盖、未映射 0）、建设状态计数、未映射与待确认事项、复用成果、自检与遗留；本仓专写公开版（本地交付路径已按负责人裁定改为非本地化表述）。关联工作包：D1；被同 ID v2 替代。引入提交：b06810c |
| DOC-019 | docs/zcode-output/reports/20261224_FINANCE_D1_DELIVERY_REPORT_v2.md | FINANCE | REPORT | v2 | 20261224 | DRAFT | D1 交付报告 v2（定向修订）：修正 v1 交付状态陈述（v1 已入仓分支并推送、未合并 main）；优先级统计同步修正（P0×19/P1×12/P2×6）；登记 v2 文件、SHA-256、基线、遗留与 D2 启动输入。关联工作包：D1。引入提交：128b7a0 |

（`README.md` 与 `SOURCE_INDEX.md` 为索引基础设施，不登记；子目录 `.gitkeep` 为占位文件，不登记。）

> **版本形态说明**：2026-12-22 财务历史资料归档批次文件（DOC-001～DOC-009，含 DOC-003）均为**脱敏公开版**——确定性替换内部标识与人员姓名＋对纯内部执行细节做显式省略（〔…略〕），**均非逐字全文**；省略口径与替换规则见 DOC-009 §四。各文件中涉及 MIT 许可证的表述已加「公开版注」：MIT 仅为 2026-12-18 内部拟定方向，截至 2026-12-22 权利人书面授权未完成，本仓无 LICENSE 文件、README「许可证」一节为「待授权」，MIT 未生效。
