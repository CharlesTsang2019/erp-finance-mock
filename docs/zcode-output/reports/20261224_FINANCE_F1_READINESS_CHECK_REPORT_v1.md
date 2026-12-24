# F1 实际开发启动核查报告（候选 v1）

> 任务：FinanceMock F1 实际开发启动前置核查（第一个实际开发任务的启动前置核查，非文档审查、非治理修订）。
> 基线：`main @ dd2a8f32f5be92a58cd7f523babd208ca31b7ff8`（2026-12-24 实测，本地＝origin/main，工作树干净）。
> 版本：**v1（2026-12-24）候选稿**，状态 **DRAFT**（待 ChatGPT 独立审查与负责人批准；SOURCE_INDEX 登记待授权后另行处理，沿用现行登记口径）。
> 性质：只读核查——核查过程未修改任何代码、未建分支、未提交、未推送、未建 PR；不重复审查已批准的治理制度、不重复已完成的前置验收；全部结论以仓库实际状态为依据。

## 一、main 分支最新 commit 与项目状态

| 项 | 实测结果 |
|---|---|
| main 最新提交 | `dd2a8f3`＝Merge PR #12（feat/d2-docs-publish，D2 十四份候选文档入 main） |
| 同步状态 | 本地 main ＝ origin/main ＝ dd2a8f3；`git status` 干净 |
| 近期历史 | e9f7580＝Merge PR #11（D1 需求拆解与盘点文档）→ 3 条 docs(D2) 提交 → dd2a8f3；**自 B2-2A 后 main 只进过文档，代码零变动** |
| 在途任务 | 在途任务登记均为已合并任务的遗留行，无在途实施会话占用工作树 |
| 治理与文档 | 治理制度（Review Governance v1.0 候选）、SOURCE_INDEX（DOC-001~019）、D1 v2、D2 v1.2 候选稿均在 main；**D2 v1.2 仍 DRAFT（待 ChatGPT 第三轮定点复核＋负责人批准）**，开放裁决项＝12-30 口径与 F-4-03 红冲口径（文档内登记，不阻塞批次 0） |

## 二、D1 合并后的实际代码与目录结构

D1（PR #11）与 D2（PR #12）均为纯文档任务：`git diff --stat e9f7580..HEAD -- apps/web/src/pages/FinanceMock` 为空。实际业务代码仍为 B2-2A 交付形态，**共享前缀 `apps/web/src/pages/FinanceMock/`＝16 文件／1999 行**（逐文件 wc -l 实测）：

```
apps/web/src/pages/FinanceMock/
├── components/  MockSubjectSelect.tsx(51)  DemoWatermark.tsx(15)
├── constants/   index.ts(41)  seedSubjects.ts(29)  seedVouchers.ts(173)
├── services/    voucherApi.ts(213)  storage.ts(97)  mockApi.ts(22)  types.ts(72)
├── Vouchers/    index.tsx(294)  voucherColumns.tsx(117)  VoucherFormModal.tsx(296)
├── Workbench/   index.tsx(187)
└── __tests__/   voucherApi.test.ts(207)  storage.test.ts(130)  seedBalance.test.ts(55)
```

前缀外（宿主壳）：`config/config.ts`（仅 antd/initialState/model/mfsu/esbuildMinifier，无 request/mock/openapi/proxy）、`config/routes.ts`（/user/login、/op4/workbench、/op4/vouchers、404）、`src/app.tsx`（mock 会话＋ProLayout＋登录守卫）、宿主契约三件（excelExport＋4 用例、ProDescriptions、useDetailModalStyles）。

**勘误提示（不阻塞）**：架构方案 v1.2 §2.2 标题写「17 文件／2014 行」，实测为 **16 文件／1999 行**——「16 个既有文件（1999 行）」实际已含 DemoWatermark.tsx(15 行)，其后的「＋DemoWatermark」系重复计入。建议随 D2 第三轮定点复核顺手更正。

## 三、技术架构、数据层与核心模块

**现状架构（实测）**：两页演示应用，页面直调 `services/voucherApi.ts`；数据层＝浏览器 `localStorage`（`finMock.*` 键族，storage.ts 提供缺失/损坏回种子、发号、重置、快照导出/导入）；无后端、无登录（任意用户名进入）、无拦截器、无 mock 目录、无 OpenAPI 生成链路。页面消费范式＝`res.code === 200 ? res.data : message.error(...)`（只认 200，是 D2-01 要统一的动因）。栈：@umijs/max 4.6.82／antd 6.6.5／pro-components 3.1.15-2（fork，catalog 锁定）／react 18.3.1／TS 5.8.2；Node ≥22（实测 22.23.1）、pnpm 10.32.1。

**核心模块**：
- **凭证域**：状态机 `DRAFT→APPROVED→POSTED→REVERSED`；红冲＝负向分录＋原号 `-R`；种子凭证 173 行；借贷试算（seedBalance 6 用例）。
- **工作台**：统计卡、待审核列表、演示数据重置、备份导出/导入。
- **已知缺陷 V4**（README 登记，未修复）：新建凭证点「新增分录行」清空既有行已填内容＋初始行只读死行＋取消重开脏行残留。当前 main 代码证据在位：`VoucherFormModal.tsx:65`（Form.useWatch）、`:90`（form.setFieldValue 整体回写）、`:273`（newRecordType:'dataSource'）、`:275`（`record: () => ({ id: Date.now() })` 行键）——与架构方案 §11.2 假设 H1~H3 一一对应。

**D2 目标架构（候选稿，未实施）**：四层＝页面 → 层②生成 Service（`src/services/finance/`，@umijs/openapi）→ 层③mock 处理器（`FinanceMock/mock/`，信封约定 code 201 创建/500 业务失败、HTTP 恒 200）→ 层④内存仓库＋纯函数（`db.ts`＋seeds）；契约唯一事实源 `contract/finance-openapi.json`。缺口清单（契约文件、生成物、request 插件、mock.include、统一拦截器、start:finance-mock 脚本）实测确认全部不存在，消除断点在批次 1/2——**属排期设计，不构成开工障碍**。

**数据库结论**：无真实数据库。现状 localStorage；目标态为进程内存层④（dev server 重启回种子）。演示口径已由架构方案 §13 风险表管理。

## 四、已有自动化测试及运行结果（2026-12-24 实测）

| 闸 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `pnpm tsc` | **0 错误**（退出码 0） |
| 单测 | `pnpm jest src/pages/FinanceMock src/utils` | **4 套 38/38 通过**（voucherApi 15＋storage 13＋seedBalance 6＋excelExport 4，22.4s） |
| lint | — | 核查任务只读零改动，无改动文件可跑；基线无在途未提交改动 |
| build＋dist 扫描 | — | 核查任务未跑（只读任务不产构建物；最近一次全绿记录见 B2-2A 交付报告） |

**覆盖局限**（架构方案 §10 已登记）：38 用例全部为纯逻辑层（jsdom＋localStorage mock），**组件交互类缺陷（V4 即属此类）现有测试覆盖不到**——批次 0 将引入 `@testing-library/react`（devDep，TD-10 两仓同版本登记）补组件级测试。

## 五、就绪判断：是否可以开始实际开发

**结论：可以开工——技术条件全绿，F1（＝排期批次 0「V4 修复」）自身无阻塞条件；但有一个流程口径需负责人一句话裁定（见下）。**

| 维度 | 状态 | 依据 |
|---|---|---|
| 代码基线 | ✅ | main 干净、与远端同步、前缀代码与 B2-2A 验收态逐字节一致 |
| 质量闸基线 | ✅ | tsc 0＋38/38（本日实测复现） |
| F1 设计输入 | ✅ | 架构方案 §11 已给出复现路径、根因假设 H1~H3、影响面排查项、修复方向候选、测试清单与验收标准 |
| 批次 0 阻塞条件 | ✅ 无 | 排期表 §3/§4：批次 0 不依赖 D2 产物（唯一 devDep 登记项 TD-10），且本身是批次 6 与独立运行验收的硬前置 |
| D2 批准流 | ⚠️ 进行中 | D2 v1.2 仍 DRAFT；**批次 1 起的硬前置＝架构方案获批**（排期 §4 批次 1 阻塞条件明写；§8.2「实施无法在 D2 获批前开工」是就整体排期而言） |

**需负责人裁定的口径**：排期 §8.2 整体口径（「D2 获批前实施不开工」）与批次 0 自身口径（阻塞条件＝无）存在表面张力。**本报告推荐：批次 0 先行开工，不等 D2 批准**——理由：①批次 0 是缺陷修复，不消费契约/生成链路等 D2 产物；②它阻塞批次 6（P0 凭证录入）与独立运行验收，越早修越好；③12-30 压缩路径（§8.7）的第一步就是它，等批准会直接吃掉窗口。若负责人选择严格串行（全部批次等 D2 批准），F1 开工时点顺延至批准日，其余结论不变。

## 六、F1（批次 0｜V4 修复）具体方案

**任务名建议**：`v4-fix`（分支 `feat/v4-fix`；单批任务，新开实施对话，按仓库现行「一批＝一对话＝一任务分支＝一次 PR」节奏）。

**范围**（架构方案 §11 全部）：
1. 根因调查：只读排查锁定版 pro-components fork 源码中 EditableProTable recordCreator 与 Form 值同步机制；按 H1（内部 dataSource 与 Form 失步）→H2（useEffect 回写竞态，`VoucherFormModal.tsx:64-92`）→H3（`Date.now()` 行键碰撞）排序验证；先写失败组件用例锁根因（先红后绿）。
2. 影响面排查：编辑既有草稿共用同一弹窗＋initialValues 注入路径，预期同样受影响——批次内实测并记录；查看态确认不受影响。
3. 受控状态修复（候选方向，按调查结论定稿）：弹窗自持分录行 useState 受控、editableKeys 受控并纳入初始行、取消/重开依赖 destroyOnHidden＋状态随组件重建、提交时由受控状态组装 VoucherInput。**约束：不改 pro-components 版本、不加运行时依赖**。
4. README「已知问题」撤除。

**涉及现有文件**：`apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx`（296 行，唯一代码修改点）；`README.md`（撤已知问题一节）；`apps/web/package.json`（唯一 devDep 登记 `@testing-library/react`，TD-10 两仓同版本，catalog 无变化）。

**预计新增**：`apps/web/src/pages/FinanceMock/__tests__/VoucherFormModal.test.tsx`（6~7 条组件用例：新建态加行不清空既有行／初始行可编辑可删／借贷互斥双向清零／不平衡红字提示＋保存被拦／编辑草稿回显与保存／取消重开无残留／视影响面加编辑态加行回归）；本地方案文件与批次报告（不入库）。

**实施步骤**：① `git switch -c feat/v4-fix`（自最新 main）→ ② 根因调查＋失败用例 → ③ 影响面实测 → ④ 修复 → ⑤ 组件用例补齐 → ⑥ 闸＝tsc 0＋改动文件 eslint/prettier＋新用例＋既有 38 用例回归 → ⑦ README 撤已知问题 → ⑧ 小步提交（对外可读信息）→ ⑨ push／建 PR／合并逐次经负责人授权 → ⑩ 合并后新开 `/verify` 会话做五条页面回归（不在实施对话整页实测）。

**验收标准**（架构方案 §11.6）：①B1 V4 原路径复测通过（加行不清空、初始行可用）；②新建→草稿→审核→过账全链可用；③编辑既有草稿回归；④取消重开干净；⑤既有 38 用例回归＋tsc 0。

**风险**：
| # | 风险 | 处置 |
|---|---|---|
| 1 | 根因落在 pro-components fork 内部，组件侧无法修复 | 立即停下按 TD-10 同款流程报批升级依赖；12-30 压缩路径随之失效并整体顺延（排期 §8.7 已预登记） |
| 2 | devDep 登记的两仓触点 | 批次报告列明「内部项目侧同版本登记」待办，公开仓侧先行不等内部侧 |
| 3 | 批次 0＋1 合并压缩（若获批）拉长单对话 | 与「长对话及时换新」纪律有张力；建议本轮先单做批次 0，合并压缩由负责人在排期 §8.6 待批事项里一并裁定 |
| 4 | 修复回归面 | 只动弹窗内部状态管理，不触接口/存储/列表页，既有 38 用例＋5 条页面回归兜底 |

## 七、交付与后续

- 本报告完成即停，等待项目负责人批准。批准后按 §六 启动实施批（独立任务分支 `feat/v4-fix`，一批一对话，按仓库现行工作流执行）。
- 并行建议：D2 v1.2 的 ChatGPT 第三轮定点复核继续推进（批次 1 硬前置）；勘误（§二 17/2014→16/1999）可随该轮顺手更正。

## 附：证据清单（2026-12-24）

- `git fetch origin && git status -sb` → `## main...origin/main`（无偏差）；`git rev-parse HEAD origin/main` → 均为 dd2a8f3。
- `find apps/web/src/pages/FinanceMock -type f | wc -l` → 16；`wc -l` 合计 1999。
- `git diff --stat e9f7580..HEAD -- apps/web/src/pages/FinanceMock` → 空；e9f7580 时点 ls-tree 亦 16 文件/1999 行。
- `pnpm tsc` → 退出码 0；`pnpm jest src/pages/FinanceMock src/utils` → 4 suites / 38 tests 全过。
- `grep -n "useWatch|setFieldValue|Date.now|editableKeys|newRecordType" VoucherFormModal.tsx` → :65/:90/:44/:273/:275 命中（V4 证据在位）。
