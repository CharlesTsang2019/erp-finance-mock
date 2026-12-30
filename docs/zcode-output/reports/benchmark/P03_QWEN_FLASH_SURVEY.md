# FinanceMock P-03 会计期间管理独立调查报告（六模型基准 M3）

- 版本：v1.0（DRAFT，待 ChatGPT 独立审查）
- 调查基线：`b438d6d72d22d13c82825ca3a69ebf4499132e83`（统一基线，已核验全等）
- 调查日期：2026-12-30
- 报告性质：只读调查，不含任何代码改动

## 1. 模型及运行环境信息

- 模型名称：Qwen3.8-Flash
- 实际使用模型 ID：`uni-ai/qwen3.8-flash`（会话环境注入，与任务书 M3 行一致）
- 模型返回的版本信息：未获取（响应元数据无版本字段）
- 推理配置及档位／是否默认配置：未获取（宿主会话不暴露）
- 实际上游供应商／计费主体与渠道：待验证——路由 ID 不等于上游供应商与计费主体，无法在本环境确认
- 执行宿主：ZCode 桌面会话（Linux）；工作树经 git worktree 从主仓创建，共享底层对象库，并非完全独立仓库

## 2. worktree 初始化记录

- 仓库身份核验：`origin` ＝ `CharlesTsang2019/erp-finance-mock`（公开仓库），通过
- 基线存在性：`git cat-file -e b438d6d^{commit}` 通过；主工作区状态干净
- 专属分支：`feat/bench-m3-qwen-flash`；worktree：`../finemock-bench-m3-qwen-flash`
- 初始化命令与输出摘要：主仓执行 `git branch feat/bench-m3-qwen-flash b438d6d…` 与 `git worktree add ../finemock-bench-m3-qwen-flash feat/bench-m3-qwen-flash`，输出 `准备工作区（检出 'feat/bench-m3-qwen-flash'）／HEAD 现在位于 b438d6d Merge pull request #28 …`；worktree 内核验 `git rev-parse HEAD` ＝ `b438d6d72d22d13c82825ca3a69ebf4499132e83`（全等基线）、`git branch --show-current` ＝ `feat/bench-m3-qwen-flash`、`git status --porcelain` 0 行，全部通过
- 本地排除识别：`.git/info/exclude` 挡住的规程文件（AGENTS.md、plans/ 等）不随 worktree 检出，本调查全部经主仓只读取证，不受影响

## 3. 调查范围与方法

范围：P-03 会计期间管理的实际实现（任务书 §4 十二项）。方法：

1. 只读代码走查：页面组件→服务层→存储层→常量/类型，调用链逐环核对（引用一律 文件:行号）。
2. 交叉核对凭证域与期间域的耦合（voucherApi／VoucherFormModal／Vouchers 页／Workbench）。
3. 现有单测实跑：`pnpm exec jest src/pages/FinanceMock/__tests__/settingsApi.test.ts` → 21/21 通过（2026-12-30，本机）。
4. OpenAPI 契约核对：`contract/finance-openapi.json` 路径枚举。
5. 需求口径核对：产品路线图 v1.0 批次 4 验收条款与 F-3-15 分期边界。
- 未做：浏览器整页实测（属页面验证线，非本阶段范围）；需求原始文档 v1 全文未入本仓，F-2-02 细目以路线图/D1 页面映射为代理口径（相关结论已标待验证）。

## 4. 项目结构和核心调用链

- 路由：`/op4/settings/periods`（`apps/web/config/routes.ts:4`，账套参数页 routes.ts:3）
- 页面：`Settings/Periods/index.tsx`（152 行，ProTable＋状态筛选 Form＋启用 ConfirmActionButton）
- 服务：`services/periodApi.ts`
  - `listPeriods()`（:61-64）：`loadPeriods()` 全量读 → 按 id 倒序
  - `enablePeriod(id)`（:67-79）：存在性＋仅 NOT_STARTED 校验 → `applyEnabledPeriod(id)` → 回读返回
  - `applyEnabledPeriod(id)`（:34-47）：置目标 ENABLED、原 ENABLED 回 NOT_STARTED（CLOSED 不动）→ 整键写 `finMock.periods` → 同步 `finMock.book.enabledPeriod`
  - `currentEnabledPeriod()`（:50-58）：账套启用期间↔ENABLED 期间互证，异常回退 `DEFAULT_PERIOD`
- 账套联动：`services/bookApi.ts:25-40` `updateBook` 改启用期间＝隐式启用切换（拒绝不存在/已结账）；共用 `applyEnabledPeriod` 避免双写不一致
- 存储：`services/storage.ts`（finMock.* 前缀键，整键覆盖、缺失/损坏回种子）；无 HTTP 请求层
- 类型/常量：`services/types.ts:89-96`（MockPeriod 三态）；`constants/index.ts:19,60-73`（DEFAULT_PERIOD 与标签/色/选项）；种子 `constants/seedSettings.ts:35-42`（2026-10/11 CLOSED、2026-12 ENABLED、2027-01~03 NOT_STARTED）
- 下游消费：`Workbench/index.tsx:135-137` 用 `currentEnabledPeriod()` 统计当期借方发生额

## 5. 已实现功能清单

1. 期间列表展示（期间/状态/操作三列，倒序）——已验证
2. 按状态筛选（未启用/已启用/已结账）＋重置——已验证
3. 启用动作（仅未启用可用；带确认文案）——已验证
4. 唯一启用期间不变量（自动停用原期间）——已验证（代码＋单测）
5. 账套启用期间同步（periodApi 与 bookApi 双向共用一个切换函数）——已验证（代码＋单测）
6. 结账/反结账/年结入口＝无（明确划归期末处理域，页面 Alert 留提示）——已验证（属设计边界，非缺失）

## 6. 需求覆盖情况

- 路线图批次 4 验收「会计期间状态可展示」：满足（§5 第 1/2 项）。
- F-2-02 功能细目原文未入本仓：以映射表（路线图 :134）＋D3 交付报告口径为代理，覆盖判定＝**符合当前登记范围**；细目级差异＝待验证。
- 年结生成期间（F-3-15）一期不排演示（路线图 :174-175）→ 「期间页无生成入口」符合分期边界，但见 §7 之 P3-①。

## 7. 发现的问题及优先级

| 级别 | 问题 | 证据 | 影响 |
|---|---|---|---|
| P1 | 凭证域与期间状态完全脱耦：新建/编辑凭证不校验期间是否存在、是否已启用/已结账，可对 CLOSED 期间（如 2026-10）录凭证 | `services/voucherApi.ts:104,119`（`input.period \|\| DEFAULT_PERIOD` 直落，无任何期间校验）；`Vouchers/VoucherFormModal.tsx:195-201`（期间＝自由月份选择器，仅 required，未接期间列表） | 数据一致性演示失真；结账域上线前即可产生违规凭证 |
| P1 | 切换启用期间后，凭证侧默认期间仍是常量 2026-12 而非当前启用期间 | `constants/index.ts:19`；`VoucherFormModal.tsx:76,146`；`Vouchers/index.tsx:232`（查询默认值）；对照 `periodApi.ts:50-58`（`currentEnabledPeriod()` 只被 Workbench 消费） | P-03 的「当前期间」语义未贯通到 P-11/P-12 链路 |
| P2 | 期间与凭证日期无互斥校验：period 与 voucherDate 各自独立必填，可互相矛盾（如 2027-01 期间＋2026-12-15 日期） | `VoucherFormModal.tsx:190-201`（两字段无关联规则）；`voucherApi.ts:104-105,118-120` | 单据口径不一致，影响后续账簿/报表演示 |
| P2 | 成功分支散写 `code === 200`，违反本模块 D2-01 统一口径（应 `isBizSuccess`） | `Settings/Periods/index.tsx:50`；口径出处 `services/mockApi.ts:24-25` | 信封口径扩集（201/0）后此处静默走失败分支；纪律一致性问题 |
| P3 | 期间总量只有种子 6 期，未启用期用尽后无法继续启用且页面无提示（年结未上线的演示死路） | `seedSettings.ts:35-42`；页面无新增入口（`Periods/index.tsx` 全文） | 长演示场景受限；属设计边界的可用性缺口 |
| P3 | `finMockImport` 恢复备份时不校验「单 ENABLED＝账套启用期间」不变量，构造备份可破坏不变量 | `services/storage.ts:83-104`（仅校验键前缀与种子版本标记） | 演示态自愈依赖 `currentEnabledPeriod` 回退，列表可出现双 ENABLED |
| P3 | `currentEnabledPeriod()` 回退分支（无 ENABLED 时回 DEFAULT_PERIOD）无测试覆盖；`enablePeriod` 返回处 `as MockPeriod` 强转无兜底 | `periodApi.ts:57,78` | 低风险健壮性问题 |
| P3 | 列表无分页（`pagination={false}`）——固定小数据量下无实害，与任务书 §4 第 8 项对照如实登记 | `Periods/index.tsx:144` | 无 |

## 8. 业务规则与边界分析

- 状态机：`NOT_STARTED → ENABLED → CLOSED`；`ENABLED → NOT_STARTED`（自动回退）。回 CLOSED 与反结账属期末处理域，本域不提供（`periodApi.ts:9-12` 注释与实现一致——已验证）。
- 不变量：全程至多一个 ENABLED，且＝账套启用期间（`applyEnabledPeriod` 单点维护——已验证）；入口双保：`enablePeriod` 拒非 NOT_STARTED（:74-76）、`updateBook` 拒不存在/已结账（bookApi.ts:28-34）。
- 边界（推断类）：`applyEnabledPeriod` 若被传入不存在的 id（现无调用路径）会写出「账套启用期间指向不存在期间」的悬空态，回退 `currentEnabledPeriod`＝DEFAULT_PERIOD（:53-58）——推测（静态分析，无触发路径）。
- 排序语义：id 倒序＝YYYY-MM 字典序＝时间序（:62）——已验证（含跨年 2026↔2027）。
- 账套页可改期间选项＝全部非 CLOSED（含未启用＝隐式启用，Book/index.tsx:156-158＋bookApi.ts:35）——已验证。

## 9. 测试覆盖情况

- 有：`__tests__/settingsApi.test.ts:33-78` 期间 4 用例（种子形态、非法启用、单 ENABLED＋账套跟随、连续切换）＋`:80-111` 账套联动 3 用例（含 updateBook 改期间）；本机实跑 21/21 通过。
- 缺：①Periods 页面组件级测试（渲染/筛选/启用交互）无任何用例（`__tests__/` 目录仅 VoucherFormModal 有组件测试）——已验证（缺失属实）；②`currentEnabledPeriod` 回退分支无断言；③凭证创建与期间状态的耦合本就不存在校验，自然无测试（见 §7 P1）。
- 契约测试：`contract.test.ts` 不含 period（OpenAPI 契约无期间端点，属四层迁移后续项——已验证）。

## 10. 改进建议及实施优先级（仅建议，不在本调查实施）

| 优先级 | 建议 | 对应问题 |
|---|---|---|
| 高 | 凭证保存/编辑增加期间合法性校验（期间存在且非 CLOSED），默认期间取 `currentEnabledPeriod()` | P1×2 |
| 中 | period↔voucherDate 一致性规则（同期月内） | P2 |
| 中 | `Periods/index.tsx:50` 改 `isBizSuccess` | P2 |
| 低 | 演示辅助：允许在页面上「生成下一期」或扩种子区间（不伪装成年结功能，标注演示口径） | P3-① |
| 低 | `finMockImport` 后跑一次不变量自愈（复用 `applyEnabledPeriod` 归一） | P3-② |

## 11. 已验证、推测、待验证事项

- 已验证：§5 清单全部；§7 各问题的代码证据（文件:行号）；单测 21/21 实跑；契约 JSON 枚举。
- 推测：§8 边界悬空态（无触发路径）；页面交互行为（未浏览器实测，依代码阅读）。
- 待验证：F-2-02 原始细目差异；页面真实渲染与手感（归页面验证线）；模型上游供应商/计费主体；§6.2 运行数据多数项。

## 12. Token、费用和运行效率记录

- 会话创建时间：2026-12-30；调查开始～结束：2026-12-30 15:20 ～ 16:49（本地时间，调查与报告编制跨同一日，16:49 定稿批准；报告落盘与提交在当日实施会话完成）。
- 输入/输出/缓存 Token：未获取（宿主会话内无账单接口）。
- 实际费用：未获取；估算费用：不提供（避免冒充账单）。
- 工具调用次数：约 25 次（自估，调查阶段）。
- 限流/重试/排队/超时：未遇到（未获取精确统计）。
- 人工干预：2 次（确认推荐口径「全部按推荐」；一次「继续」推进）。
- 执行形态：串行单会话；「六会话并存」不等于「六模型并行执行」。

## 13. 关键原始证据

（均为基线 b438d6d 上只读节选，行号与正文一致）

1. `periodApi.ts:74-76`——`if (hit.status !== 'NOT_STARTED') { return withDelayError('只有未启用的期间才能启用'); }`
2. `periodApi.ts:36-41`——`if (p.id === id) { ... status: 'ENABLED' } ... p.status === 'ENABLED' ? 'NOT_STARTED' : p.status`
3. `periodApi.ts:43-46`——账套同步：`if (book.enabledPeriod !== id) { finMockSave(FIN_MOCK_KEYS.book, { ...book, enabledPeriod: id, ... }) }`
4. `bookApi.ts:32-33`——`if (period.status === 'CLOSED') { return withDelayError('已结账期间不能设为启用期间'); }`
5. `voucherApi.ts:104/119`——`period: input.period || DEFAULT_PERIOD,`（create/update 两处，前后无期间状态校验代码）
6. `VoucherFormModal.tsx:195-201`——`<ProFormDatePicker name="period" ... fieldProps={{ picker: 'month' }} rules={[{ required: true, ... }]}`（无期间列表约束）
7. `Periods/index.tsx:50`——`if (res.code === 200) {`（对照 `mockApi.ts:24-25` 口径注释）
8. `seedSettings.ts:36-41`——6 条种子期间原文
9. `finance-openapi.json` paths 枚举＝`/api/finance/vouchers` 系 6 条，无 period 路径
10. 单测实跑尾行——`Tests: 21 passed, 21 total`（settingsApi.test.ts，2026-12-30）

## 14. 最终调查结论

P-03 会计期间页在**当前登记范围内已满足需求且实现质量良好**：三态模型、启用规则、唯一启用不变量、账套同步均有代码与单测双证，无重复建设必要；年结/结账缺口符合分期边界，不应误判为本域缺陷。真正的价值缺口在**跨域耦合**：期间状态没有约束凭证域、当前启用期间没有贯通凭证录入默认值（§7 P1 两条），建议作为「期间驱动的凭证链路」替代改进方向（§10）。本调查不实施任何修复。
