# D3 · PR #17 定点修复报告（v1，DRAFT，供独立复核）

| 项        | 内容                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| 任务      | ChatGPT 对 PR #17 的独立审查意见定点修复（F-01 ～ F-04 ＋四项其他问题检查）                                               |
| 仓库/分支 | `CharlesTsang2019/erp-finance-mock` · `feat/d3-basic-pages`（修复提交 `ba527ff`，随后为报告提交）                         |
| PR        | [#17](https://github.com/CharlesTsang2019/erp-finance-mock/pull/17)（OPEN，目标 `main`；按指令不合并、不关闭、不建新 PR） |
| 日期      | 2026-12-24                                                                                                                |
| 基线      | 修复前分支尖 `a9c1a8f`；修复后代码尖 `ba527ff`（完整 diff：`a9c1a8f..ba527ff`）                                           |

## 1. 修复文件清单（26 文件，+578/-506）

**服务层（6）**：`services/periodApi.ts`（单 ENABLED 不变量＋账套同步）、`services/bookApi.ts`（启用期间一致性切换）、`services/subjectApi.ts`（entrySubjectOptions/entrySubjectIssue 单源＋纯数字编码校验＋ Sonar 项）、`services/voucherApi.ts`（记账科目服务层校验）、`services/voucherTemplateApi.ts`（同校验＋样例金额非负＋可选链）、`services/auxApi.ts`（停用档案不可对照＋ find→some）。

**共享组件（1 新增）**：`components/listActions.tsx`（LinkActionButton/ConfirmActionButton，原生 button 替代无 href `<a>`）。

**页面（9）**：八个 `Settings/*/index.tsx`（操作列换共享按钮＋ isBizSuccess ＋未用导入＋ S3358/S7778/S6478）＋`Workbench/index.tsx`（isBizSuccess ＋ void 悬浮 Promise）。

**去重（2）**：`constants/seedSubjects.ts`（21 条对象字面量 → 紧凑元数据表＋装配函数，数值逐项不变）、`config/routes.ts`（8 条同构路由 → 数据化装配）。

**选择器（2）**：`components/MockSubjectSelect.tsx`、`Vouchers/voucherColumns.tsx`（科目选项切 entrySubjectOptions 单源）。

**测试（6，改 5 新 1）**：`voucherApi.test.ts`（＋ 3 用例）、`subjectApi.test.ts`（＋ 3 用例＋ S5906）、`settingsApi.test.ts`（＋ 3 用例＋ S5906 ＋旧断言按新不变量修正）、`voucherTemplateApi.test.ts`（＋ 2 用例＋ S5906）、`VoucherFormModal.test.tsx`（科目裁剪换末级科目 1001）、`mockApi.test.ts`（新增，isBizSuccess 成功集验证）。

## 2. F-01 会计期间状态一致性（P1）——已修复

- **单 ENABLED 不变量**：`periodApi.applyEnabledPeriod` 为唯一切换核心——启用目标期间、其余已启用期间回「未启用」、账套启用期间同步写为目标期间；`enablePeriod`（校验仅未启用可启用）与 `bookApi.updateBook`（账套改启用期间）共用该核心，杜绝双写不一致。全程不可能出现多个 ENABLED。
- **账套一致性**：`updateBook` 改启用期间＝存在且未结账校验通过后执行启用切换——选择未启用期间即隐式启用并停用原期间（页面提示语同步更新）；已结账期间仍被拒。
- **工作台当前期间**：`currentEnabledPeriod()` 改为以账套启用期间为准（该期间须为 ENABLED 态，异常态回退首个 ENABLED／默认期间），与账套参数保持一致。
- **测试**（settingsApi.test.ts，3 例新增＋ 1 例按新不变量修正）：
  - `F-01：启用新期间自动停用原期间，全程仅一个 ENABLED，账套启用期间跟随`；
  - `F-01：连续切换期间保持单 ENABLED 不变量`（2027-01→2027-02→2027-03 连续切换，逐次断言唯一 ENABLED ＋账套同步＋工作台口径）；
  - `F-01：账套改启用期间即启用切换（未启用期间自动启用、原期间停用）`；
  - 原用例「仅未启用期间可启用；已启用/已结账返回业务失败」的「已启用」样例从 `2026-12` 改为切换后的当前启用期间 `2027-01`（旧行为下 2026-12 保持 ENABLED 故可断言重复启用被拒；新行为下它已被切换停用、允许再启用——这正是 F-01 要求的语义，连续切换用例已覆盖该路径）。

## 3. F-02 会计科目末级校验（P1）——已修复

- **单源口径**：`subjectApi.entrySubjectOptions()`＝未封存且末级的科目集合，三处消费方（MockSubjectSelect、凭证分录列 buildEntryColumns、模板分录列）全部切换，选择器从源头只允许选末级未封存科目。
- **服务层强制（不依赖前端）**：`subjectApi.entrySubjectIssue(code)` 返回不可用原因（不存在／已封存／非末级）；`voucherApi.saveVoucher` 与 `voucherTemplateApi.saveTemplate` 逐分录调用，任一分录科目不合规即整单拒绝（code 500 ＋中文原因）。种子凭证所用科目全部为末级（实测清单核对），既有数据与用例不受影响。
- **测试**：voucherApi.test.ts 新增 3 例（父级 1002 拒绝／封存 1122 拒绝／不存在 9999 拒绝）；voucherTemplateApi.test.ts 新增 `F-02：父级科目与封存科目不能用于模板分录`；subjectApi.test.ts 新增 `entrySubjectOptions 只含未封存的末级科目` 与 `entrySubjectIssue 三类原因`；组件测试 VoucherFormModal.test.tsx 的科目裁剪由父级科目 1002 换为末级科目 1001（新建提交与编辑草稿两用例随改，断言同步）。

## 4. F-03 统一业务成功响应判断（P2）——已修复（含报告描述修正）

- D3 新增页面与 Workbench 共 31 处 `res.code === 200 / !== 200` 全部替换为 `isBizSuccess()`（200/201/0 成功集，mockApi.ts 既有谓词）；`grep` 复核：前缀内新增/改动页面 0 处散写残留（凭证管理既有页面的旧范式不属本批范围，未动）。
- **新增 `mockApi.test.ts`**：成功集 {200, 201, 0} 全放行、500 与未知 code 拒绝。
- **交付报告描述修正**：D3 交付报告 v1 §5 曾写「新页面成功判定一律走谓词」，与 v1 时点实际实现（散写 code === 200）不符——本次已在原报告该句补注「PR #17 审查后随修复批统一落地，v1 描述与当时实现不一致，已修正」（见 `20261224_FINANCE_D3_DELIVERY_REPORT_v1.md` §5 修订标注）。

## 5. 四项其他问题检查结论

| 项                           | 结论                                                | 处置                                                                                                |
| ---------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 科目编码严格数字校验         | 确认存在缺口（原仅校验长度规则，`14a3` 可过）       | **已修**：`parseLevel` 加 `^\d+$`，错误文案明示「纯数字」；测试 2 例                                |
| 辅助档案停用后可否被对照引用 | 确认存在缺口（savePartnerMapping 只校验存在与维度） | **已修**：停用档案建立对照被拒（「请先启用」）；编辑引用不受影响（口径：停用只挡新引用）；测试 1 例。**修订注（复核修复轮）**：v1 时点代码把停用拦截放在新增/编辑分支之前，实际连「编辑沿用停用档案」也一并拒绝，与本格「编辑引用不受影响」描述不符——已按复核意见定点修复并补 3 例测试，见 §12 |
| 账套是否允许选择未启用期间   | 属 F-01 一致性范畴                                  | **已修**：选择未启用期间＝隐式启用切换（F-01 设计口径，页面提示与测试同步）；未结账校验保持         |
| 凭证模板样例金额有效性       | 确认存在缺口（负数/非有限数可参与试算）             | **已修**：非有限数字或负数被拒（「大于等于 0」）；测试 1 例                                         |

## 6. F-04 SonarCloud 质量门禁

**修复前**（推送 `a9c1a8f` 后的分析，任务下达时点）：Quality Gate **ERROR**——`new_reliability_rating = 3（C）`（阈值 A=1）、`new_duplicated_lines_density = 6.3%`（阈值 ≤3%）；其余（security/maintainability/hotspots reviewed）达标。

**问题明细（52 项 OPEN）与处置**（未采用任何排除扫描范围/降门槛/隐藏手段）：

| 规则                                           | 数量 | 级别  | 处置                                                                                                          |
| ---------------------------------------------- | ---- | ----- | ------------------------------------------------------------------------------------------------------------- |
| S6844（无 href 的 `<a>` 用作按钮／键盘不可达） | 18   | MAJOR | 全部修复：列表操作列统一改用 `listActions.tsx` 的原生 button 组件（antd Button type="link"）                  |
| S6848（非原生交互元素）                        | 7    | MAJOR | 同上（同一根因）                                                                                              |
| S1082（点击元素无键盘监听）                    | 7    | MINOR | 同上（button 原生可聚焦）                                                                                     |
| S9383（悬浮 Promise）                          | 1    | MAJOR | Workbench 两处 `void` 标注（useEffect 的 loadAll 与清单 IIFE）                                                |
| S1854（赋值未使用）                            | 1    | MAJOR | subjectApi 删除未用的 `now`                                                                                   |
| S3358（嵌套三元）                              | 1    | MAJOR | Subjects 弹窗标题抽独立函数 modalTitle                                                                        |
| S6478（组件内定义组件）                        | 1    | MAJOR | VoucherTemplates 合计行抽模块级纯函数 renderEntriesSummary                                                    |
| S1128（未用导入）                              | 4    | MINOR | 删除 Periods 的 PageContainer、Subjects 的 loadSubjects、VoucherTemplates 的 getTemplate/VoucherTemplateInput |
| S7778（push 合并）                             | 1    | MINOR | Subjects 操作列改数组字面量装配                                                                               |
| S7754（find 当 some 用）                       | 2    | MINOR | subjectApi.deleteSubject／auxApi.deleteAuxItem 改 `.some()`                                                   |
| S7771（slice 负索引）                          | 1    | MINOR | subjectApi `slice(0, -2)`                                                                                     |
| S6582（可选链）                                | 1    | MINOR | voucherTemplateApi `amountExpr?.trim()`                                                                       |
| S5906（用 toHaveLength）                       | 3    | MINOR | 三个测试文件各 1 处                                                                                           |

**修复后新增扫描项的二次收口**：`ba527ff` 触发的重分析暴露 3 个新项（`listActions.tsx` 的 S6759 props 未标只读 ×2、`voucherTemplateApi.saveTemplate` 认知复杂度 17>15 的 S3776 CRITICAL）——已随提交 `639ed21` 修复（props 加 readonly；分录校验抽独立函数 `validateTemplateEntries`），终态分析确认清零（见 §10）。

**重复率**：重复大头＝`seedSubjects.ts`（156 行，21 条同构对象字面量）与 `routes.ts`（40 行，8 条同构路由）——分别改为紧凑元数据表＋装配函数／数据化数组（数值与路由三元组逐项保持不变）；页面间操作列的同构块经共享按钮组件收敛。`VoucherFormModal.tsx` 与模板表单的 19 行同构残留**未动**（该文件为 V4 修复批交付物，含回归用例，按「最小必要修改」约束保留；见 §8）。

**修复后**：见 §10 重分析结果（推送 `ba527ff` 触发，结果随 CI 完成回填）。

## 7. 测试命令与实际结果

| 检查             | 命令                                                                     | 结果                                                                                       |
| ---------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| TypeScript       | `pnpm tsc`                                                               | 0 错误                                                                                     |
| ESLint           | `pnpm exec eslint <26 个改动文件>`                                       | 0 问题                                                                                     |
| Prettier         | `pnpm exec prettier --write <改动文件>` 后 `--check`                     | 全过                                                                                       |
| FinanceMock 定向 | `cd apps/web && pnpm exec jest src/pages/FinanceMock`                    | **8 套件 90/90**（较修复前 +14 用例；中途 1 例旧断言与新不变量冲突，按 §2 说明修正后全绿） |
| 全量 Jest        | `pnpm jest`                                                              | **9 套件 94/94**（FinanceMock 90 ＋契约文件 excelExport 4）                                |
| 构建             | `pnpm build`                                                             | 成功                                                                                       |
| 泄露闸           | 本批未推送 main、仅任务分支追加提交；报告提交前对本批 diff 复跑泄露 grep | 0 命中                                                                                     |

## 8. 尚未解决事项及原因

1. `VoucherFormModal.tsx` 与模板表单间 19 行同构残留（EditableProTable 范式）：该文件属 V4 修复批交付物且带 6 个组件级回归用例，本轮按「最小必要修改、不重新开发、保留既有架构」约束未重构；对整体重复率的影响已被 seedSubjects/routes 去重覆盖（终态 2.1%＜ 3%，见 §10）。如复核对残留有异议，建议另开小批处理。
2. 页面级浏览器交互验证仍属后续页面验证批次（本轮为代码级定点修复）。
3. `ba527ff` 重分析暴露的 3 个新扫描项（S6759×2、S3776）已随 `639ed21` 修复；终态分析（`639ed21`）确认 PR #17 OPEN 问题＝ 0，无遗留。

## 9. 分支与提交信息

- 仓库：`CharlesTsang2019/erp-finance-mock`；分支：`feat/d3-basic-pages`；PR：[#17](https://github.com/CharlesTsang2019/erp-finance-mock/pull/17)（OPEN）。
- 修复提交：`ba527ff fix: 期间唯一启用与科目末级校验等审查修复`（26 文件 +578/-506，正式闸与 Sonar 重分析绑定此提交）；`639ed21 fix: 新增组件只读属性与模板校验函数复杂度收敛`（2 文件 +34/-23，终态分析绑定）；完整代码 diff：`a9c1a8f..639ed21`。
- 本报告随独立提交推送（docs-only，SHA 回填于发布记录）；**远端分支尖端与本地最终提交一致性**＝推送后执行 `git fetch origin && git rev-parse HEAD origin/feat/d3-basic-pages` 逐字核对，结果回填于 §11。

## 10. SonarCloud 修复后重分析（终态，绑定提交 `639ed21`）

| 指标                           | 修复前（任务下达时点） | 修复后（终态分析） | 门禁阈值 |
| ------------------------------ | ---------------------- | ------------------ | -------- |
| Quality Gate                   | **ERROR**              | **OK（通过）**     | —        |
| new_reliability_rating         | 3（C）❌               | **1（A）**✅       | ≥1（A）  |
| new_duplicated_lines_density   | 6.3%❌                 | **2.1%**✅         | ≤3%      |
| new_security_rating            | 1（A）✅               | 1（A）✅           | ≥1（A）  |
| new_maintainability_rating     | 1（A）✅               | 1（A）✅           | ≥1（A）  |
| new_security_hotspots_reviewed | 100%✅                 | 100%✅             | 100%     |

- **OPEN 问题数**：修复前 52 项 → 终态 **0 项**（52 项全部修复清零；过程中暴露的 3 个新项 S6759×2/S3776 亦已修复并确认清零，见 §6）。
- 数据来源：SonarCloud PR 装饰分析（pull request key ＝ 17），2026-12-24 经 API 实查 `get_project_quality_gate_status` 与 `search_sonar_issues_in_projects`（issueStatuses=OPEN）；未使用任何范围排除或规则降级手段。

## 11. 复核定点修复（第二轮：对照停用档案口径，2026-12-24）

**问题**（ChatGPT 复核 PR #17 @ `f34d552` 提出，P2）：`auxApi.savePartnerMapping` 把停用拦截放在新增/编辑分支之前——既有对照关联的档案被停用后，即使只改名称等其他字段也无法保存；与本报告 §5「编辑引用不受影响（停用只挡新引用）」的描述不一致。

**修复**（仅动 `auxApi.ts` 一处逻辑，不重构、不涉其他页面）：
- 新增对照：一律禁止引用停用档案（拦截移入新增分支，编码唯一等原校验不变）；
- 编辑既有对照：沿用原档案（`dimItemId` 未变）允许修改其他字段；
- 编辑更换档案：仅当 `dimItemId` 发生变更时要求新档案处于启用状态——不允许借编辑建立新的停用档案引用；
- 维度一致、编码唯一、存在性校验位置与语义均未改动。

**新增测试**（`__tests__/settingsApi.test.ts`，对照域 3 例，测试总数 90→93）：
1. `复核修复：既有对照沿用停用档案仅改名称仍可保存`（M001 关联 C001 停用后改名保存成功，对照档案不变）；
2. `复核修复：停用档案对照更换为启用档案可以成功`（M001 由停用 C001 换到启用 C002，成功且落库）；
3. `复核修复：停用档案对照更换为其他停用档案必须失败`（换到停用 C003 被拒，报「停用」）。

既有两例保持有效：`停用档案不能建立对照`（新增禁用停用档案）与维度不一致用例（原校验不回归）。

**验证**（实际执行）：`pnpm tsc` 0 错误；`pnpm exec eslint <2 个改动文件>` 0 问题；Prettier 过；`pnpm exec jest src/pages/FinanceMock` **8 套件 93/93**；`pnpm build` 成功。本轮改动仅限服务层逻辑收敛与测试，未触碰 Sonar 已清零的扫描面；推送后 Sonar 随 PR 自动重分析。

**diff 范围**：`f34d552..＜本轮代码尖＞`（auxApi.ts 逻辑一处＋settingsApi.test.ts 三用例）。

## 12. 发布记录

- 报告提交：`d3ef60e docs: 新增 PR #17 审查修复报告并修订 D3 交付报告描述`（含本报告新增与 D3 交付报告 §5 修订注；docs-only，不影响 §10 所绑定的代码终态分析）。
- 双端尖端核对：本报告推送后执行 `git fetch origin && git rev-parse HEAD origin/feat/d3-basic-pages`——本地与远端均为 `d3ef60e0d2b1b161b908ab589a1234bc17428fb3`，**一致**（2026-12-24 实测）。本节回填提交后再核对一次，结果随交付说明回报。
- 复核修复轮追加：代码提交 `bb7a7a1 fix: 往来对照停用档案口径改为只挡新引用`（auxApi.ts＋settingsApi.test.ts；diff 范围 `f34d552..bb7a7a1`）；报告更新提交 `f46fed6 docs: 修复报告补充对照口径复核修复`。双端尖端核对：推送后 `git fetch origin && git rev-parse` 实测本地与 origin/feat/d3-basic-pages 均＝`f46fed6f2cbf060c68698a112d076bf5febea2ca`，**一致**（2026-12-24）。本行回填提交后再核对一次，结果随交付说明回报。
