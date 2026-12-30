# FinanceMock P-03 会计期间管理独立调查报告（M6：Kimi-K3.1-Pro）

- 报告版本：v1.0
- 调查日期：2026-12-30
- 测试阶段：第一阶段（只读调查）
- 统一代码基线：`b438d6d72d22d13c82825ca3a69ebf4499132e83`
- 调查对象：FinanceMock P-03 会计期间管理
- 执行分支：`feat/bench-m6-kimi`

> 本报告由 M6 独立形成。调查与成文过程中未读取其他模型的调查报告、中间结果或 PR，也未修改业务代码、测试、配置及其他模型成果。文中“已验证”包括有明确代码路径的静态验证；涉及浏览器交互、异常样本运行复现和页面观感的事项另行标为“待验证”，不与运行实测混写。

## 1. 模型及运行环境信息

| 项目 | 记录 |
|---|---|
| 模型名称 | Kimi-K3.1-Pro |
| 实际会话模型 ID | `c09a8e13-b074-419a-adff-651599509f43/kimi/kimi-k3.1-pro` |
| 宿主模型清单渠道 | 联通智枢 · UniAI；渠道名称不等于已证实的上游供应商 |
| 推理配置 | 默认 `max` 档，本任务未切换模型或推理档 |
| 上游供应商 | 待验证；不根据模型 ID 或渠道前缀推断 |
| 计费主体与渠道 | 待验证；未取得账单或计费主体证明 |
| 项目运行约束 | Node ≥ 22、pnpm 10.32.1；本调查未安装或升级依赖 |
| 工作区 | M6 专属 Git worktree；仅用于本模型调查与报告 |
| 数据环境 | 静态代码与 Jest service 测试证据；未操作真实浏览器 localStorage |

调查、方案定稿和本次报告实施均保持同一 M6 模型。Token、实际费用、上游提供方及计费主体没有可复核数据，统一见第 12 节，不作估算或补猜。

## 2. worktree 初始化记录

1. 核验远端为公开仓库 `CharlesTsang2019/erp-finance-mock`，统一基线提交存在。
2. 调查开始时主工作树停在 `main`，存在本地未跟踪的基准任务书及编辑器历史目录；调查未清理、移动或提交这些文件。
3. `origin/main` 与统一基线均为 `b438d6d72d22d13c82825ca3a69ebf4499132e83`。
4. 按任务书建立 M6 专属 worktree `../finemock-bench-m6-kimi` 和专属分支 `feat/bench-m6-kimi`，HEAD 与统一基线全等。
5. 核对本地排除规则和项目规程；专属 worktree 不被描述为完全独立的 Git 仓库，因为它与主工作树共享对象库及部分仓库级配置。
6. 报告实施前再次核对：专属 worktree 被跟踪文件干净，HEAD、`origin/main` 与统一基线一致，远端尚无 M6 分支，目标报告不存在。
7. 全程未切换或修改其他模型 worktree、分支和报告，未修改 `main` 或 `sync/finance-mock`。

## 3. 调查范围与方法

### 3.1 范围

本次沿以下链路检查 P-03：

- 页面路由、列表、状态筛选、启用按钮和确认交互；
- `periodApi`、`bookApi`、`voucherApi` 与 localStorage 存储；
- 期间数据模型、种子数据、状态转换及唯一启用约束；
- 账套启用期间同步、工作台当前期间消费、新建凭证期间默认值；
- 备份导入对期间与账套不变量的影响；
- OpenAPI 当前边界、相关测试与需求文档；
- 已实现功能、需求差异、缺陷边界和后续任务优先级。

### 3.2 方法

1. 以统一基线为准读取页面、service、类型、种子、测试和公共需求文档。
2. 沿“路由 → 页面 → service → localStorage → 消费方”追踪实际调用关系。
3. 对照 D3 交付范围与需求文档，区分当前 P-03 页面范围、跨域联动和 P-18 期末处理。
4. 运行既有 `settingsApi` 与 `voucherApi` 定向测试；测试环境回退及限制见第 9 节。
5. 报告实施阶段逐项复核方案中的文件与行号，未发现基线漂移。

本批不做整页浏览器实测，不构造或导入损坏备份，不修改 localStorage，不实施调查中发现的任何问题。

## 4. 项目结构和核心调用链

### 4.1 P-03 页面与存储

路由 `apps/web/config/routes.ts:4` 将 `/op4/settings/periods` 映射到 `Settings/Periods/index.tsx`。

```text
Settings/Periods/index.tsx
  ├─ loadRows()
  │    └─ listPeriods()
  │         └─ loadPeriods()
  │              └─ finMockLoad(finMock.periods, 种子)
  │                   └─ 页面按 appliedFilter.status 过滤并展示
  └─ handleEnable(row)
       └─ enablePeriod(row.id)
            ├─ 校验期间存在且 status === NOT_STARTED
            └─ applyEnabledPeriod(id)
                 ├─ 目标期间 → ENABLED
                 ├─ 其他 ENABLED 期间 → NOT_STARTED
                 └─ 同步写 finMock.book.enabledPeriod
```

证据：

- 页面读取与浏览器端筛选：`apps/web/src/pages/FinanceMock/Settings/Periods/index.tsx:26-46,95-119`。
- 列表倒序：`apps/web/src/pages/FinanceMock/services/periodApi.ts:60-64`。
- 启用校验：`apps/web/src/pages/FinanceMock/services/periodApi.ts:67-78`。
- 唯一启用及账套同步：`apps/web/src/pages/FinanceMock/services/periodApi.ts:34-47`。
- 存储键和 JSON 读写：`apps/web/src/pages/FinanceMock/services/storage.ts:13-30`。

### 4.2 账套入口

`bookApi.updateBook` 在启用期间变化时校验目标存在且非 `CLOSED`，随后复用 `applyEnabledPeriod`：`apps/web/src/pages/FinanceMock/services/bookApi.ts:24-39`。账套页编辑入口位于 `apps/web/src/pages/FinanceMock/Settings/Book/index.tsx:45-66`，期间选项及“仅未结账期间可选”提示位于同文件 `:147-161`。

因此，期间页启用与账套页修改启用期间共享同一状态切换核心，而不是两套各自写状态的逻辑。

### 4.3 当前期间与凭证消费方

工作台通过 `currentEnabledPeriod()` 取得当前期间，并据此筛选凭证、计算本期借贷发生额：`apps/web/src/pages/FinanceMock/Workbench/index.tsx:132-153`。

`currentEnabledPeriod()` 优先取账套启用期间且要求其状态为 `ENABLED`；失配时回退到首个 `ENABLED`，再回退固定默认期间：`apps/web/src/pages/FinanceMock/services/periodApi.ts:49-58`。

新建凭证表单没有调用上述函数，而在 `apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx:66-81` 使用 `DEFAULT_PERIOD`。这形成第 7 节 M6-02 的跨域默认值差异。

### 4.4 当前接口架构

P-03 当前使用手写 service＋localStorage。OpenAPI 的 tags 当前只有 `voucher`，paths 从凭证端点开始：`apps/web/src/pages/FinanceMock/contract/finance-openapi.json:8-10`。D3 交付报告明确四层迁移留待后续批次：`docs/zcode-output/reports/20261224_FINANCE_D3_DELIVERY_REPORT_v1.md:20-26`。因此“没有 P-03 HTTP 端点”是既有架构迁移边界，不作为本次新回归。

## 5. 已实现功能清单

| 功能 | 实现情况 | 证据 | 可信程度 |
|---|---|---|---|
| 期间列表 | 按 id 倒序展示 | `services/periodApi.ts:60-64` | 已验证（代码＋service 测试） |
| 三态模型 | `NOT_STARTED / ENABLED / CLOSED` | `services/types.ts:88-96` | 已验证 |
| 状态筛选与重置 | 查询设置在页面端过滤；重置清空条件 | `Settings/Periods/index.tsx:26-46,95-119` | 已验证（静态）；页面观感待验证 |
| 启用动作显隐 | 仅 `NOT_STARTED` 行显示确认按钮 | `Settings/Periods/index.tsx:58-83` | 已验证（静态） |
| 启用限制 | 不存在、已启用、已结账期间返回业务失败 | `services/periodApi.ts:67-78` | 已验证（代码＋测试） |
| 唯一启用约束 | 目标置 `ENABLED`，其他已启用期间回 `NOT_STARTED` | `services/periodApi.ts:34-47` | 已验证（代码＋测试） |
| 账套同步 | 期间切换同步 `book.enabledPeriod` | `services/periodApi.ts:42-46` | 已验证（代码＋测试） |
| 账套反向入口 | 账套修改期间复用同一切换核心，拒绝不存在或已结账期间 | `services/bookApi.ts:24-39` | 已验证（代码＋测试） |
| 工作台当前期间 | 本期统计跟随 `currentEnabledPeriod()` | `Workbench/index.tsx:132-153` | 已验证（静态） |
| 演示种子 | 两个月已结账、2026-12 已启用、2027 年一季度未启用 | `constants/seedSettings.ts:34-42` | 已验证（代码＋测试） |
| 关闭分页 | 当前 6 条种子一次展示 | `Settings/Periods/index.tsx:121-145` | 已验证（静态） |

以上路径省略的共同前缀为 `apps/web/src/pages/FinanceMock/`。

## 6. 需求覆盖情况

| 需求或范围 | 覆盖判断 | 说明 |
|---|---|---|
| D3：期间列表、三态标签、状态过滤、启用动作 | 已覆盖 | D3 交付清单见 `20261224_FINANCE_D3_DELIVERY_REPORT_v1.md:28-40`，与当前代码一致 |
| 仅未启用期间可启用 | 已覆盖 | service 校验和测试均存在 |
| 唯一启用期间与账套同步 | 正常操作路径已覆盖 | 通用备份导入可绕过，单列 M6-03 |
| 凭证、单据日期必须在已启用且未结账期间内 | 未闭环 | 需求原文见 `20261222_FINANCE_REQUIREMENTS_SPEC_v1.md:216-220`；凭证链路缺口见 M6-01 |
| 新建凭证默认期间跟随当前启用期间 | 未覆盖 | 固定默认值见 M6-02 |
| 年结后生成下年 12 个期间 | 不属于 P-03 当前页面缺项 | 需求把年结列入期末处理，见同文件 `:263-269` |
| 结账、反结账 | 不属于 P-03 当前页面缺项 | 同属 P-18，当前页有提示 |
| 期间开始/结束日期 | 需求口径待统一 | 流程方案有字段，当前模型与 D3 页面未覆盖，见 M6-04 |
| P-03 OpenAPI/HTTP mock 四层迁移 | 后续架构工作 | 不作为 D3 新回归 |

**主结论：P-03 当前 D3 范围已满足，不应重复提议列表、筛选、启用或账套同步。** 更有价值的后续需求是 P-03/P-11 凭证期间联动，以及备份导入的领域一致性校验。

## 7. 发现的问题及优先级

| 编号 | 级别 | 发现与影响 | 关键证据 | 分类 |
|---|---|---|---|---|
| M6-01 | P1 | 凭证日期/期间规则未闭环。表单允许自由选择月份，保存服务未校验期间是否存在、是否为已启用且未结账，也未校验 `voucherDate` 与 `period` 是否一致；可能把凭证保存到已结账、不存在或与日期不符的期间 | 需求 `20261222_FINANCE_REQUIREMENTS_SPEC_v1.md:216-220`；`VoucherFormModal.tsx:189-200`；`services/voucherApi.ts:70-84,102-127` | 已验证（静态调用链）；运行复现待后续测试 |
| M6-02 | P1 | 期间切换后，新建凭证仍默认固定 `2026-12`，而非当前启用期间；与工作台动态当前期间口径分离 | `VoucherFormModal.tsx:66-81`；`constants/index.ts:18-19`；对照 `services/periodApi.ts:49-58` | 已验证（静态）；浏览器观感待验证 |
| M6-03 | P2 | 备份导入只检查种子版本标记并整包恢复 `finMock.*`，不校验期间数组、唯一 `ENABLED` 或账套关联；可绕过正常启用 API 的不变量 | `services/storage.ts:82-104`；可达入口 `Workbench/index.tsx:269-291` | 已验证（导入代码路径）；具体损坏样本运行验证待后续 |
| M6-04 | P2 | 流程方案要求期间开始/结束日期，当前 `MockPeriod` 只有 `id/yearMonth/status`，页面也无起止日期；属于需求与模型口径差异 | `20261222_FINANCE_PROCESS_PLAN_SPEC_v1.md:197-205`；`services/types.ts:88-96`；`Settings/Periods/index.tsx:129-145` | 已验证（文档与模型对照）；是否补字段待产品裁定 |
| M6-05 | P3 | 期间页启用成功分支仍散写 `res.code === 200`，未使用统一 `isBizSuccess`；当前服务只返回 200/500，暂未发现因此产生的现行行为故障 | `Settings/Periods/index.tsx:48-55`；`services/mockApi.ts:24-27` | 已验证 |
| M6-06 | P2（演示边界） | localStorage 整键覆盖存在多页签后写者胜；期间与账套是两次写入而非事务。正式系统需并发与事务设计，当前作为已知演示限制，不升级为回归 | `services/storage.ts:3-7`；`services/periodApi.ts:42-46` | 已验证为设计边界 |

M6-01 与 M6-02 应作为同一跨域联动需求设计，不建议只在页面上补一个下拉限制而保留服务层缺口。M6-03 也应在导入的领域数据校验层处理，而不是仅增加页面按钮校验。

## 8. 业务规则与边界分析

### 8.1 状态机与历史语义

当前正常路径实现“未启用 → 已启用”；切换时原已启用期间回到“未启用”。结账、反结账和年结不在 P-03 当前页实现，代码注释也明确其归属：`services/periodApi.ts:7-13`。因此：

- 不把未实现结账/反结账/年结误判为 P-03 当前页缺陷；
- 原期间回 `NOT_STARTED` 是已写明的演示口径，不自行推导正式财务状态机；
- 是否允许跳跃或逆序启用、是否保留历史启用痕迹，需求未给出足够依据，本报告不新增规则。

### 8.2 唯一启用不变量的适用边界

正常 `enablePeriod` 与 `updateBook` 路径可以维持至多一个 `ENABLED`，并同步账套；通用 `finMockImport` 则可直接恢复多个 `ENABLED`、零个 `ENABLED` 或账套指向异常期间的数据。`currentEnabledPeriod()` 的回退只决定展示值，不修复存储：`services/periodApi.ts:49-58`。

所以“正常启用路径有约束”不能扩大为“所有写入口都保证一致”。后续应定义导入时的结构校验、跨键一致性校验及失败后的原子恢复策略。

### 8.3 日期与期间字段口径

当前期间以 `YYYY-MM` 为 id 和 `yearMonth`。流程方案另列开始/结束日期，但是否需要持久化、按年月派生展示，或仅为流程文档中的正式系统预留，尚需产品裁定。本报告不直接建议增加字段，以免把文档差异当成已批准开发范围。

凭证侧则已有明确规则：日期必须处于已启用且未结账期间。后续设计至少要统一：

1. 期间存在性及状态校验；
2. `voucherDate` 与 `period` 的月份一致性；
3. 新建与草稿编辑两条路径的服务层校验；
4. 当前启用期间变化后的新建默认值；
5. 存量草稿在期间切换后的处理口径。

### 8.4 存储、并发与分页边界

- localStorage 两次写入没有事务，多页签后写者胜是当前演示限制，不应宣称具备正式账务事务保证。
- 页面关闭分页适合当前 6 条种子；若未来由年结持续生成期间，需重新评估数据量与分页，但当前不据此判缺陷。
- 期间页没有独立新增/编辑 UI；年结生成归 P-18，不能仅凭“没有新增按钮”认定当前 P-03 不完整。

## 9. 测试覆盖情况

### 9.1 已执行测试及环境回退

调查阶段执行 `settingsApi.test.ts` 与 `voucherApi.test.ts`，结果为 **2 套测试、39/39 通过，无快照**。

首次尝试在 M6 专属 worktree 直接启动 Jest 时，因为该 worktree 没有 `node_modules`，Jest 配置无法解析 `@umijs/max/test`，测试**未启动**；这不是断言失败。随后：

1. 以 Git 对主工作树相关 FinanceMock 源码、Jest 配置及依赖描述与 `origin/main` 做一致性核验；
2. 确认与统一基线一致后，复用主工作树既有依赖运行同一基线的上述两个测试文件；
3. 使用 `--no-cache`，不安装新依赖、不修改源码。

可在已核验同一基线且具有依赖的工作树中，用以下命令复核这两个文件（此处是等价复核命令，不冒充对原 shell 行的逐字抄录）：

```bash
cd apps/web
pnpm exec jest --no-cache --runInBand \
  src/pages/FinanceMock/__tests__/settingsApi.test.ts \
  src/pages/FinanceMock/__tests__/voucherApi.test.ts
```

本报告实施阶段只新增 Markdown，按任务契约沿用上述绑定统一基线的测试证据，未重复执行测试，也未将结果表述为“在 M6 worktree 内直接运行成功”。

### 9.2 已覆盖

`apps/web/src/pages/FinanceMock/__tests__/settingsApi.test.ts`：

- `:33-77`：4 个 P-03 service 用例，覆盖种子、启用限制、不存在期间、唯一 `ENABLED`、账套同步和连续切换；
- `:80-111`：3 个账套用例，覆盖种子、已结账/不存在期间拒绝及账套入口联动；
- `:299-304`：期间与账套同值操作后的回读。

`voucherApi.test.ts` 与上述用例合计 39 例通过，但其通过不能证明期间状态校验存在；第 7 节的缺口来自对保存路径的直接检查。

### 9.3 覆盖空白

- 没有 P-03 页面组件测试，筛选、重置、行按钮显隐、确认弹窗和异常提示未由组件测试覆盖。
- 未做浏览器实测，页面观感、真实点击和刷新后的状态仍待验证。
- 未以损坏备份运行验证多 `ENABLED`、零 `ENABLED`、账套指向不存在或已结账期间等异常路径。
- 未覆盖 `currentEnabledPeriod()` 在账套与期间失配时的全部回退分支。
- 凭证期间存在性、状态、日期一致性及默认期间联动没有对应测试，因为当前规则尚未实现。

因此，**39/39 仅表示上述两套既有 service 测试通过，不代表 P-03 页面、完整财务需求或异常数据路径均已覆盖。**

## 10. 改进建议及实施优先级

| 优先级 | 建议 | 建议范围与前置条件 |
|---|---|---|
| P1 | 建立 P-03/P-11 凭证期间联动任务 | 在 service 层统一校验期间存在、已启用且未结账、日期与期间一致；新建凭证默认当前启用期间；补新建/编辑及切换场景测试。需先裁定存量草稿与期间切换口径 |
| P2 | 为备份导入增加领域数据校验 | 校验期间结构、唯一启用、账套关联和必要的跨键约束；定义校验失败不破坏现有数据的恢复策略；补异常样本测试 |
| P2 | 统一期间起止日期需求口径 | 产品先裁定持久化字段、派生展示或正式裁剪，再决定是否改模型和页面 |
| P3 | 期间页成功分支改用 `isBizSuccess` | 可随未来 P-03 小批处理，并补成功集兼容测试；当前不作为独立紧急修复 |
| 后续架构批 | 按既定四层迁移接入 P-03 | 与契约、生成 Service、HTTP mock 批次统一安排，不在本调查中单独返工 |
| 后续实测 | 补 P-03 页面组件与浏览器验证 | 覆盖筛选、确认、异常提示、刷新和期间切换观感；与功能修复批绑定 |

本任务只提出后续拆分建议，不直接实施，也不把其他业务域功能强行归入 P-03 当前页面。

## 11. 已验证、推测、待验证事项

### 11.1 已验证

- 统一基线、M6 worktree、分支及报告隔离状态。
- P-03 页面、service、存储、账套与工作台之间的静态调用链。
- 正常启用路径的状态限制、唯一 `ENABLED` 与账套同步。
- 凭证表单自由选月、固定默认期间及保存服务缺少期间规则校验。
- 通用备份导入未做期间领域一致性校验。
- 流程方案与当前期间模型在起止日期字段上的差异。
- 指定两套既有 service 测试 39/39 通过及其环境回退事实。

### 11.2 推测

本报告没有把关键问题仅建立在推测上。以下属于设计判断而非已批准需求：

- M6-01/M6-02 适合合并为跨域联动任务；
- 导入校验宜放在领域层并考虑原子恢复；
- 起止日期可由年月派生还是需独立持久化，应由产品与技术方案共同裁定。

### 11.3 待验证或未获取

- 浏览器中的筛选、按钮、确认弹窗、异常提示和期间切换观感；
- 损坏备份导入后的具体运行表现与页面后果；
- 上游供应商、计费主体、Token、费用、限流和完整运行效率数据；
- GitHub 页面上的长表格、代码块和中文渲染效果。

## 12. Token、费用和运行效率记录

| 项目 | 记录 |
|---|---|
| 会话创建时间 | 未获取可靠的机器字段；仅确认调查与定稿日期为 2026-12-30 |
| 调查实际开始/结束时间 | 未获取完整起止戳；定稿记录为 2026-12-30T22:19:35+08:00 |
| 输入 Token | 未获取 |
| 输出 Token | 未获取 |
| 缓存 Token | 未获取 |
| 实际费用 | 未获取；不给出估算值冒充账单 |
| 工具调用次数 | 未获取可复核总数，不手工猜测 |
| 限流/重试/排队/超时 | 未获取平台级统计；调查记录中未见需要申报的模型限流结论 |
| 人工干预 | 用户对 Q1～Q3 回复“全部按推荐”，随后回复“定稿”；实施前要求先核查并排除本地未跟踪文件的状态噪音 |
| 并行性 | 六个会话并存不等于六路同时运行；本报告不声明实际并行度 |

无法从宿主取得的数据均保留为“未获取”，不以 Token 单价或会话时长估算替代实际账单。

## 13. 关键原始证据

### 13.1 期间状态与启用约束

`apps/web/src/pages/FinanceMock/services/periodApi.ts:34-47` 的核心行为可概括为：

```text
map periods:
  target id       → ENABLED
  other ENABLED   → NOT_STARTED
  other statuses  → unchanged
save periods
if book.enabledPeriod != target id:
  save book with target id and updatedAt
```

同文件 `:67-78` 在调用该核心前检查期间存在且当前状态为 `NOT_STARTED`。账套入口 `services/bookApi.ts:24-39` 复用相同核心，避免两套状态写逻辑。

### 13.2 凭证规则缺口

需求 `docs/zcode-output/proposals/20261222_FINANCE_REQUIREMENTS_SPEC_v1.md:218-220` 同时给出三态和“凭证、单据日期必须在已启用且未结账的期间内”。

但 `apps/web/src/pages/FinanceMock/services/voucherApi.ts:70-84` 的保存前置校验只有分录非空、借贷平衡和科目有效性；`:102-127` 在更新与新建时直接采用 `input.period || DEFAULT_PERIOD`，未出现期间存在性、状态或日期一致性校验。表单 `Vouchers/VoucherFormModal.tsx:189-200` 允许分别选择凭证日期和任意月份。

### 13.3 固定默认期间

`apps/web/src/pages/FinanceMock/constants/index.ts:18-19` 定义 `DEFAULT_PERIOD = '2026-12'`；`Vouchers/VoucherFormModal.tsx:75-80` 在新建表单中直接使用该值。相对地，工作台 `Workbench/index.tsx:135-147` 使用 `currentEnabledPeriod()` 计算本期统计，证明两个消费方的当前期间口径不同。

### 13.4 导入边界

`apps/web/src/pages/FinanceMock/services/storage.ts:82-104` 的导入流程为：JSON 解析 → 检查对象形态 → 检查种子版本键存在 → 清空现有 `finMock.*` → 按键恢复。该流程没有检查 `finMock.periods` 的内容，也没有检查 `finMock.book.enabledPeriod` 与期间状态的关联。工作台 `Workbench/index.tsx:269-291` 提供实际导入入口。

### 13.5 测试证据定位

- `apps/web/src/pages/FinanceMock/__tests__/settingsApi.test.ts:44-54`：仅未启用可启用及错误分支；
- 同文件 `:56-77`：唯一启用、账套同步及连续切换；
- 同文件 `:90-110`：账套期间校验与反向联动；
- 同文件 `:299-304`：同期间回读；
- 调查执行结果：上述 settings 测试与 voucher service 测试合计 39/39，通过环境及限制见第 9 节。

## 14. 最终调查结论

1. **P-03 当前 D3 范围已满足。** 期间列表、三态展示、状态筛选、仅未启用可启用、正常路径唯一启用和账套同步均有实现及相应 service 测试，不建议重复建设。
2. **最高优先级后续价值在跨域联动。** 凭证日期/期间约束和新建凭证默认期间未与当前启用期间闭环，列为 P1；需要服务层规则、表单默认值和测试共同处理。
3. **正常启用路径的不变量不能覆盖通用导入。** 备份导入可写入不一致期间数据，列为 P2，后续应做领域校验而非仅页面限制。
4. **起止日期属于需求口径差异。** 在产品裁定前不直接增加字段；年结、结账和反结账继续归 P-18，不计为 P-03 当前页缺项。
5. **证据边界明确。** 39/39 是两套既有 service 测试结果，首次 worktree 直接启动未成功，随后在同基线依赖环境回退运行；页面交互、异常备份运行复现和完整运行数据仍未验证或未获取。

综上，建议后续按“P1 凭证期间联动 → P2 导入领域校验与需求口径裁定 → P3 统一成功谓词及页面实测”的顺序安排独立任务，本调查不进入代码实施。

## 附：发布记录

| 项目 | 记录 |
|---|---|
| 仓库 | `CharlesTsang2019/erp-finance-mock` |
| 分支 | `feat/bench-m6-kimi` |
| 报告路径 | `docs/zcode-output/reports/benchmark/P03_KIMI_SURVEY.md` |
| 报告初版提交 SHA | `ce2150a37661df281ee53ee78c9b808caa2a29fb`；发布记录补充提交及最终分支尖以 PR 回读为准 |
| PR 地址 | `CharlesTsang2019/erp-finance-mock#34`（GitHub PR 简写，目标 `main`，OPEN） |
| 合并状态 | 按任务要求保持 OPEN、不合并；合并须另行授权 |

最终分支尖、完整 PR 链接及本地/GitHub 一致性核验登记在本地方案批次报告与交付信息中，避免在文件内部写入无法自指的最终提交哈希。
