# P-03 会计期间管理独立调查报告（M5＝Qwen4-Max）

> 六模型独立实测·第一阶段（只读调查）
> 统一代码基线：`b438d6d72d22d13c82825ca3a69ebf4499132e83`
> 调查对象：FinanceMock P-03 会计期间管理
> 报告版本：v1.0｜生成日期：2026-12-30
> 独立性声明：本报告由 M5 会话独立完成，未读取、未参考任何其他模型的调查报告、中间结果或 PR；所有结论均基于对统一基线代码的只读审读与现有单测运行。

---

## 1. 模型及运行环境信息

| 项 | 值 | 可信度 |
|---|---|---|
| 模型名称 | Qwen4-Max | 任务书给定 |
| 任务书路由 ID | `uni-ai/AL/qwen4-max` | 任务书 §2 M5 行给定 |
| 运行时自报模型标识 | `66428592-897b-42d0-b60c-0a5f7fa65a1d/AL/qwen4-max` | 会话环境自报（原样记录，不解读前缀含义） |
| 实际上游供应商 | **未获取** | 不得按路由 ID 前缀猜测 |
| 实际计费主体／计费渠道 | **未获取** | 同上 |
| 版本细节（能确认的） | **未获取** | 运行时未返回可确认的版本号 |
| 推理配置／档位 | 默认（未另行指定） | 会话未显式设置推理档位 |
| 运行平台 | linux x64（debian13） | 会话环境自报 |
| Node / 包管理 | Node 22.23.1 / pnpm 10.32.1 | 主仓只读复跑单测时实测 |

说明：模型路由 ID 不等于实际上游供应商，也不等于计费主体。凡无法从运行时确认的信息一律标「未获取」，不按 ID 前缀推断。

## 2. worktree 初始化记录

**调查阶段形态（如实记录）**：P-03 调查本体在 /survey 阶段于主工作树只读完成——当时主工作树停在 `main`、工作区干净、`HEAD`＝统一基线 `b438d6d`（与基线全等）。B01 实施阶段按任务书 §3 创建 M5 专属 worktree 后，再将本报告落盘于该 worktree。

**专属工作区**：worktree 目录 `../finemock-bench-m5-qwen4max`，分支 `feat/bench-m5-qwen4max`，从统一基线 `b438d6d` 创建。worktree 共享 Git 底层对象库与仓库级配置，**不是完全独立的 Git 仓库**。

**九步核验输出摘要**（任务书 §3.1，全部通过）：

| 步 | 核验项 | 结果 |
|---|---|---|
| 1 | 仓库身份 `git remote get-url origin` | `CharlesTsang2019/erp-finance-mock` ✓ |
| 2 | 基线存在 `git cat-file -t b438d6d…` | `commit` ✓ |
| 3 | 主仓库状态 `git status -sb` | `## main...origin/main`，仅两个本地未跟踪目录（任务书与编辑器历史，永不入库），无被跟踪文件改动 ✓ |
| 4 | 目标 worktree／分支是否已存在 | 分支不存在；M1～M4 worktree 属其他模型，未触碰 ✓ |
| 5 | 目标目录 `test -e ../finemock-bench-m5-qwen4max` | `ABSENT` ✓ |
| 6 | `git worktree add -b feat/bench-m5-qwen4max … b438d6d` | 新分支创建成功，HEAD 现在位于 b438d6d ✓ |
| 7 | worktree 内 `git rev-parse HEAD` / `git status -sb` | HEAD＝`b438d6d72d22d13c82825ca3a69ebf4499132e83`，分支 `feat/bench-m5-qwen4max`，工作区干净 ✓ |
| 8 | 本地排除规则 `.git/info/exclude` | 含 `/AGENTS.md`、`/.zcode/`、`/plans/` 等，本地规程文件挡在库外 ✓ |
| 9 | 加载本地规程＋复核 | 规程副本 sha256 与主仓一致（`51389a02…`），加载后工作区仍干净 ✓ |

异常处置：九步任一异常即停报，未通过删目录／强制重置／清理未提交修改绕过；未退回主仓库工作区执行调查落盘。

## 3. 调查范围与方法

**方法**：只读代码审读（文件路径＋行号定位）＋现有单测运行（主仓只读复跑）。不改任何业务代码／测试代码，不实施调查发现的问题。

**任务书 §4 十二项逐项对应**：

| # | 调查项 | 本报告对应节 |
|---|---|---|
| 1 | 页面组件与交互逻辑 | §4、§5 |
| 2 | API 接口及调用链 | §4 |
| 3 | 数据模型及 Mock 数据 | §4、§8 |
| 4 | 会计期间状态及状态转换 | §8 |
| 5 | 期间启用规则 | §5、§8 |
| 6 | 唯一启用期间约束 | §8 |
| 7 | 账套与会计期间关联 | §4、§8 |
| 8 | 页面筛选、查询、分页及异常处理 | §5、§7（G3/G7） |
| 9 | 数据新增、编辑、启用操作完整性 | §5、§7（G4） |
| 10 | 相关测试及测试覆盖 | §9 |
| 11 | 现有实现与产品需求差异 | §6、§7（G1/G2） |
| 12 | 业务规则漏洞和边界问题 | §7（G4/G5/G6）、§8 |

## 4. 项目结构和核心调用链

P-03 相关文件（路径相对仓库根，行号基于基线 `b438d6d`）：

- 页面：`apps/web/src/pages/FinanceMock/Settings/Periods/index.tsx`
- 期间 API：`apps/web/src/pages/FinanceMock/services/periodApi.ts`
- 账套 API：`apps/web/src/pages/FinanceMock/services/bookApi.ts`
- 存储基座：`apps/web/src/pages/FinanceMock/services/storage.ts`
- Mock 工具：`apps/web/src/pages/FinanceMock/services/mockApi.ts`
- 种子：`apps/web/src/pages/FinanceMock/constants/seedSettings.ts`、`constants/index.ts`
- 类型：`apps/web/src/pages/FinanceMock/services/types.ts`
- 下游消费：`apps/web/src/pages/FinanceMock/Workbench/index.tsx`、`Settings/Book/index.tsx`
- 路由：`apps/web/config/routes.ts:4`（`/op4/settings/periods`）
- 测试：`apps/web/src/pages/FinanceMock/__tests__/settingsApi.test.ts`

**核心调用链**：

```
PeriodsPage.loadRows (Periods/index.tsx:26)
  └─ listPeriods (periodApi.ts:61)  → loadPeriods (:16) → finMockLoad(finMock.periods, 种子回退)
  └─ 客户端状态过滤 (Periods/index.tsx:32-34)

PeriodsPage.handleEnable (Periods/index.tsx:48)
  └─ enablePeriod (periodApi.ts:67)  守卫：存在 (:70) ＋ 仅 NOT_STARTED (:74)
       └─ applyEnabledPeriod (periodApi.ts:34)  唯一 ENABLED ＋ 账套 enabledPeriod 跟随 (F-01)
            ├─ savePeriods → finMockSave(finMock.periods)
            └─ loadBookRaw → finMockSave(finMock.book, enabledPeriod=id)

BookPage 改启用期间 (Settings/Book/index.tsx)
  └─ bookApi.updateBook (bookApi.ts:25)  校验存在 (:29) ＋ 拒 CLOSED (:32)
       └─ applyEnabledPeriod (bookApi.ts:35)  与 enablePeriod 共用，避免双写不一致

Workbench 期间统计 (Workbench/index.tsx:135-136)
  └─ currentEnabledPeriod (periodApi.ts:50)  账套优先 ＋ 异常回退首启/DEFAULT_PERIOD
  └─ loadPeriods (periodApi.ts:16)
```

**结构事实**：期间 API 为手写本地 mock，存储走 `localStorage`（键 `finMock.periods`／`finMock.book`，整键覆盖）。生成契约 `apps/web/src/pages/FinanceMock/contract/finance-openapi.json` 仅含 vouchers 六路径（`/api/finance/vouchers` 及 `{id}`／audit／unaudit／post／reverse），**期间 API 不在生成契约链内**。

## 5. 已实现功能清单

| 功能 | 实现位置 | 状态 |
|---|---|---|
| 期间列表（id 倒序＝新期间在前） | `periodApi.ts:61-64`；`Periods/index.tsx:122-145` | 已实现 |
| 按状态筛选（客户端过滤） | `Periods/index.tsx:32-34,95-119` | 已实现 |
| 期间启用（仅 NOT_STARTED，ConfirmActionButton 二次确认） | `periodApi.ts:67-79`；`Periods/index.tsx:65-73` | 已实现 |
| 唯一启用期间约束（启用新期间自动停用原期间） | `periodApi.ts:34-47`（F-01） | 已实现 |
| 账套启用期间同步 | `periodApi.ts:43-46`；`bookApi.ts:25-40` | 已实现 |
| 当前期间读取（账套优先＋异常回退） | `periodApi.ts:50-58` | 已实现 |
| 演示口径声明（Alert） | `Periods/index.tsx:91` | 已实现 |
| 缺失/损坏存储回种子 | `periodApi.ts:16-18` | 已实现 |

**未提供（正确范围边界）**：期间新增／编辑／删除 UI；结账／反结账／年结。页面头注（`Periods/index.tsx:15-18`）与 Alert（:91）明确：期间由年结一键生成、结账/反结账属期末处理域（P-18），本页只提供启用动作。`pagination={false}`（:144，种子仅 6 行）。

## 6. 需求覆盖情况

对照需求 `docs/zcode-output/proposals/20261222_FINANCE_REQUIREMENTS_SPEC_v1.md` §5.1（账套与期间，:216-220）：

| 需求点（§5.1） | 实现情况 | 判定 |
|---|---|---|
| 一期只建演示公司一个账套 | 种子单账套（`seedSettings.ts:17` book） | 已覆盖 |
| 期间状态：未启用、已启用、已结账 | `types.ts:89` `MockPeriodStatus='NOT_STARTED'\|'ENABLED'\|'CLOSED'` | 已覆盖 |
| 年结后一键生成下年 12 个期间 | 年结属 P-18，未上线（路线图 F-3-15 登记项） | 正确边界，非 P-03 当前必实现 |
| **凭证、单据日期必须在已启用且未结账的期间内**（:220） | `saveVoucher` 无期间合法性校验（见 G1） | **未落地** |

路线图 `docs/product/FINANCEMOCK_PRODUCT_ROADMAP_v1.0.md`：P-18 期末处理（F-3-12～F-3-14 结转损益/结账/反结账，:87 待建设）；F-3-15 年结为登记项、归属 P-18、Mock 首期不排入演示（:149）。故结账/反结账/年结不在 P-03 当前页面范围内属正确边界，不认定为 P-03 缺陷。

**结论**：P-03 本体（列表/筛选/启用/唯一启用/账套同步）已满足当前演示范围；需求 §5.1 的「凭证日期期间合法性」规则未落地，但其执行点在凭证录入侧（P-11），不强行归入 P-03 页面缺陷（见 §7 归属口径）。

## 7. 发现的问题及优先级

| # | 级别 | 结论 | 证据（file:line） | 分类 |
|---|---|---|---|---|
| G1 | 高 | 需求 §5.1「凭证、单据日期必须在已启用且未结账的期间内」未落地：`saveVoucher` 接受任意 period，无存在/ENABLED/CLOSED 校验，无 voucherDate↔period 一致性校验；凭证测试全用 2026-12 无负例 | `services/voucherApi.ts:104,119`（`period: input.period \|\| DEFAULT_PERIOD`）；需求 `…REQUIREMENTS_SPEC_v1.md:220` | 已验证 |
| G2 | 中 | 新建凭证默认期间硬编码 DEFAULT_PERIOD，不跟随 `currentEnabledPeriod()`；启用 2027-01 后新建仍默认 2026-12（已停用），诱发 G1 | `Vouchers/VoucherFormModal.tsx:76`（`period: dayjs(\`${DEFAULT_PERIOD}-01\`)`），:146 回退亦 DEFAULT_PERIOD | 已验证 |
| G3 | 低 | 页面散写 `res.code === 200`，违反 `services/mockApi.ts:24` 明文 D2-01 规则（成功分支一律 isBizSuccess）；当前功能等价 | `Settings/Periods/index.tsx:50`；规则 `services/mockApi.ts:24-26` | 已验证 |
| G4 | 边界 | 无期间新增途径（年结 P-18 未上线）：2027-03 启用后无 NOT_STARTED 期间，演示死胡同只能重置 | `periodApi.ts` 无 create；种子 6 期间（`seedSettings.ts:35-42`） | 已验证 |
| G5 | 边界 | 启用无顺序约束：可回跳早期期间、可跳期间；需求未定义顺序，演示口径可接受但登记 | `periodApi.ts:34-47,74` | 行为已验证／业务影响＝推测 |
| G6 | 边界 | `finMockImport` 只验 JSON/对象/种子版本/前缀，不验跨键不变量；手工改备份可造双 ENABLED 或账套指向不存在期间；`currentEnabledPeriod` 有回退 | `storage.ts:83-104`；回退 `periodApi.ts:50-58` | 已验证 |
| G7 | 微 | Book 页下拉渲染期同步读 storage；`handleEnable`/`loadRows` 无 catch，storage 异常成未处理 rejection | `Settings/Book/index.tsx:157`；`Periods/index.tsx:26-56` | 已验证 |

**归属口径**：G1/G2 规则出自需求 §5.1（账套与期间域），执行点在凭证录入侧（P-11），不强行归入 P-03 页面缺陷。P-03 本体已满足当前演示范围；按任务书 §4.2 提出替代性后续需求＝「凭证期间合法性校验＋默认期间跟随启用期间」（G1+G2）。

## 8. 业务规则与边界分析

**状态机**：`NOT_STARTED → ENABLED → CLOSED`（`types.ts:89`）。CLOSED 仅种子可达（2026-10/11），结账动作属 P-18 未实现，故运行期无法把期间推到 CLOSED——这是正确范围边界，非缺陷。

**唯一 ENABLED 不变量（F-01）**：`applyEnabledPeriod`（`periodApi.ts:34-47`）把目标 id 设为 ENABLED，其余 ENABLED 回退 NOT_STARTED（:39），并同步账套 `enabledPeriod`（:43-46）。`enablePeriod` 与 `bookApi.updateBook` 共用此函数，避免双写不一致。测试覆盖连续切换保持单 ENABLED（`settingsApi.test.ts:68`）。

**启用守卫**：`enablePeriod`（:67-79）要求期间存在（:70）且仅 NOT_STARTED 可启用（:74），非法返回业务失败信封（code 500）。`bookApi.updateBook`（:25-40）改启用期间时校验存在（:29）＋拒 CLOSED（:32）。Book 页下拉滤 CLOSED（`Settings/Book/index.tsx:157`）。

**账套-期间一致性**：`currentEnabledPeriod`（:50-58）账套启用期间优先，命中需同时满足 id 匹配且 ENABLED；异常态回退首个 ENABLED 或 DEFAULT_PERIOD。

**边界**：
- G4 无新增途径：种子 6 期间（2026-10/11 CLOSED、2026-12 ENABLED、2027-01/02/03 NOT_STARTED），启用完 2027-03 后无 NOT_STARTED 可启用，演示死胡同只能重置。
- G5 启用无顺序约束：可回跳/跳期间，需求未定义顺序，演示可接受但登记。
- G6 导入不验跨键不变量：`finMockImport`（`storage.ts:83-104`）只验 JSON/对象/种子版本/`finMock.*` 前缀，整包恢复（先 `finMockReset` 再逐键 save），手工改备份可造双 ENABLED 或账套指向不存在期间；`currentEnabledPeriod` 有回退兜底。
- 存储并发：整键覆盖无合并，多页签后写者胜（`storage.ts:6` 已声明，演示用单页签）。

## 9. 测试覆盖情况

`apps/web/src/pages/FinanceMock/__tests__/settingsApi.test.ts` P-03 相关覆盖点：

| 覆盖点 | 位置 |
|---|---|
| 种子期间（两月已结账、当月已启用、下年一季度未启用） | :34 |
| 仅未启用可启用；已启用/已结账返回业务失败 | :44 |
| F-01：启用新期间自动停用原期间，全程仅一个 ENABLED，账套跟随 | :56 |
| F-01：连续切换保持单 ENABLED 不变量 | :68 |
| 账套启用期间必须存在且未结账（P-02） | :90 |
| F-01：账套改启用期间即启用切换（P-02） | :102 |
| bookApi.updateBook 与 periodApi 联动后可回读 | :299 |

**运行记录**（主仓只读复跑，基线 `b438d6d`，2026-12-30）：

```
PASS src/pages/FinanceMock/__tests__/seedBalance.test.ts
PASS src/pages/FinanceMock/__tests__/voucherApi.test.ts
PASS src/pages/FinanceMock/__tests__/settingsApi.test.ts (7.959 s)

Test Suites: 3 passed, 3 total
Tests:       45 passed, 45 total
Snapshots:   0 total
Time:        8.528 s
```

**覆盖缺口**：
- 无凭证期间合法性负例（G1）：凭证测试全用 2026-12，无「期间不存在/已结账/未启用」「voucherDate 与 period 不一致」负例。
- 无导入跨键不变量测试（G6）：无「手工改备份造双 ENABLED/账套指向不存在期间」的导入测试。
- 无默认期间跟随启用期间的测试（G2）。

## 10. 改进建议及实施优先级

**只建议不实施**（任务书 §9 禁止自行实施调查发现的问题）。

| 优先级 | 建议 | 对应 |
|---|---|---|
| 高 | **替代性后续需求：凭证期间合法性校验＋默认期间跟随启用期间**——`saveVoucher` 增期间存在/ENABLED/未结账校验＋voucherDate↔period 一致性；新建凭证默认期间改取 `currentEnabledPeriod()` | G1+G2 |
| 低 | Periods 页 `handleEnable` 成功分支改用 `isBizSuccess`（对齐 D2-01） | G3 |
| 登记 | 期间新增途径（依赖 P-18 年结上线）、启用顺序约束、导入跨键不变量校验、storage 异常 catch | G4～G7 |

替代需求价值说明：G1+G2 是需求 §5.1 明文规则中唯一未落地项，且 G2 会诱发 G1（启用新期间后新建凭证仍默认已停用的旧期间），二者合并为一个「凭证期间合法性」需求最有价值，归属凭证录入侧（P-11）而非 P-03 页面。

## 11. 已验证／推测／待验证事项

**已验证**（有代码/测试/运行证据）：
- P-03 列表/筛选/启用/唯一 ENABLED/账套同步已实现（§4、§5，file:line）。
- 状态机 NOT_STARTED→ENABLED→CLOSED，CLOSED 仅种子可达（§8）。
- G1 凭证期间无校验、G2 默认期间硬编码、G3 散写 code===200、G4 无新增途径、G6 导入不验跨键不变量、G7 无 catch（§7，file:line）。
- 单测 3 套 45/45 全过（§9 运行记录）。
- 契约仅 vouchers 六路径，期间 API 不在生成链内（§4）。

**推测**（据代码推断，未充分验证）：
- G5 启用无顺序约束的**业务影响**（行为已验证，是否造成账务混乱属推测，需求未定义顺序）。
- G2 诱发 G1 的实际发生频率（取决于用户是否先启用新期间再新建凭证）。

**待验证**（缺信息/环境无法确认）：
- 实际上游供应商／计费主体／版本细节（§1，未获取）。
- Token/费用/限流/排队等运行数据（§12，未获取）。
- 多页签并发写后写者胜的实际数据丢失场景（`storage.ts:6` 已声明，未实测）。

## 12. Token、费用和运行效率记录

| 项 | 值 | 备注 |
|---|---|---|
| 调查会话日期 | 2026-12-30 | /survey 开场至约 18:13 用户确认推荐 |
| B01 实施会话时间 | 2026-12-30 约 18:25–18:30（+08:00） | 实施侧自记（worktree 初始化 18:26、state 认领 18:27、单测复跑 18:28、报告撰写 18:29） |
| 会话创建时间（精确） | 未获取 | 运行时未提供精确创建时刻 |
| 输入 Token | 未获取 | |
| 输出 Token | 未获取 | |
| 缓存 Token | 未获取 | |
| 实际费用 | 未获取 | 估算不得冒充实际账单 |
| 工具调用次数 | /survey 阶段约 20 次（估算）；B01 实施侧约 40 次（估算，自计，含报告撰写与发布） | 非精确计数 |
| 限流情况 | 未获取 | |
| 重试次数 | 未获取 | |
| 排队时间 | 未获取 | |
| 超时情况 | 未获取 | |
| 人工干预次数及原因 | 1 次（/survey 阶段用户确认 Q1～Q6 推荐） | B01 按定稿方案自主执行 |

说明：六会话同时存在不代表六模型同时执行；排队执行不描述为并行执行。凡无法获取的数据明确标「未获取」。

## 13. 关键原始证据

**G1／G2——凭证期间无校验＋默认期间硬编码**（`services/voucherApi.ts:104,119`）：

```ts
period: input.period || DEFAULT_PERIOD,
voucherDate: input.voucherDate,
```

`saveVoucher`（:70）直接取 `input.period || DEFAULT_PERIOD`，无期间存在/ENABLED/CLOSED 校验，无 voucherDate↔period 一致性校验。

新建凭证默认期间（`Vouchers/VoucherFormModal.tsx:76`）：

```ts
period: dayjs(`${DEFAULT_PERIOD}-01`),
```

`DEFAULT_PERIOD='2026-12'`（`constants/index.ts:19`），不跟随 `currentEnabledPeriod()`。

**G3——散写 code===200 违反 D2-01**（`Settings/Periods/index.tsx:50`）：

```ts
const res = await enablePeriod(row.id);
if (res.code === 200) {
```

规则（`services/mockApi.ts:24-26`）：

```ts
/** 业务成功判定（D2-01 统一成功集 {200, 201, 0}）：页面成功分支一律用它，禁散写 code === 200 */
export function isBizSuccess<T>(res: ApiRes<T>): boolean {
  return res.code === 200 || res.code === 201 || res.code === 0;
```

**唯一 ENABLED＋账套同步 F-01**（`services/periodApi.ts:34-47`）：

```ts
export function applyEnabledPeriod(id: string): void {
  const next = loadPeriods().map((p): MockPeriod => {
    if (p.id === id) {
      return { ...p, status: 'ENABLED' };
    }
    const status: MockPeriodStatus = p.status === 'ENABLED' ? 'NOT_STARTED' : p.status;
    return { ...p, status };
  });
  savePeriods(next);
  const book = loadBookRaw();
  if (book.enabledPeriod !== id) {
    finMockSave(FIN_MOCK_KEYS.book, { ...book, enabledPeriod: id, updatedAt: nowString() });
  }
}
```

**启用守卫**（`services/periodApi.ts:67-79`）：

```ts
export async function enablePeriod(id: string): Promise<ApiRes<MockPeriod>> {
  const list = loadPeriods();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) {
    return withDelayError('期间不存在或已被重置');
  }
  const hit = list[idx];
  if (hit.status !== 'NOT_STARTED') {
    return withDelayError('只有未启用的期间才能启用');
  }
  applyEnabledPeriod(id);
  return withDelay(loadPeriods().find((p) => p.id === id) as MockPeriod);
}
```

**G6——导入不验跨键不变量**（`services/storage.ts:83-104`）：

```ts
export function finMockImport(json: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('备份文件不是合法 JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('备份文件格式不正确');
  }
  const snapshot = parsed as Record<string, unknown>;
  if (!('finMock.__seedVersion' in snapshot)) {
    throw new Error('备份文件缺少种子版本信息');
  }
  // 先清现有键，再整包恢复（仅接受 finMock.* 前缀键，防注入任意键）
  finMockReset();
  Object.keys(snapshot).forEach((k) => {
    if (k.startsWith(FIN_MOCK_NS)) {
      finMockSave(k, snapshot[k]);
    }
  });
}
```

**种子期间**（`constants/seedSettings.ts:35-42`）：

```ts
periods: [
  { id: '2026-10', yearMonth: '2026-10', status: 'CLOSED' },
  { id: '2026-11', yearMonth: '2026-11', status: 'CLOSED' },
  { id: '2026-12', yearMonth: '2026-12', status: 'ENABLED' },
  { id: '2027-01', yearMonth: '2027-01', status: 'NOT_STARTED' },
  { id: '2027-02', yearMonth: '2027-02', status: 'NOT_STARTED' },
  { id: '2027-03', yearMonth: '2027-03', status: 'NOT_STARTED' },
```

**需求 §5.1 原文**（`docs/zcode-output/proposals/20261222_FINANCE_REQUIREMENTS_SPEC_v1.md:220`）：

```
- 凭证、单据日期必须在已启用且未结账的期间内。
```

**jest 运行汇总**（主仓只读复跑，基线 b438d6d）：

```
Test Suites: 3 passed, 3 total
Tests:       45 passed, 45 total
Time:        8.528 s
```

## 14. 最终调查结论

1. **P-03 核心范围已实现且有测试**：期间列表、状态筛选、期间启用、唯一启用期间约束（F-01）、账套启用期间同步均已落地，`settingsApi.test.ts` 覆盖种子/启用守卫/F-01 双向同步/连续切换/联动回读，基线复跑 3 套 45/45 全过。结账/反结账/年结属 P-18 期末处理域，不在 P-03 当前页面范围属正确边界。

2. **最有价值未完成项＝G1+G2（凭证期间合法性）**：需求 §5.1 明文「凭证、单据日期必须在已启用且未结账的期间内」未落地——`saveVoucher` 无期间合法性校验（G1），新建凭证默认期间硬编码 DEFAULT_PERIOD 不跟随启用期间（G2），G2 会诱发 G1。建议合并为一个「凭证期间合法性校验＋默认期间跟随启用期间」的替代后续需求，归属凭证录入侧（P-11），优先级高。

3. **其余为低优先级或边界登记项**：G3（散写 code===200，低）、G4（无新增途径，依赖 P-18）、G5（启用无顺序约束，边界）、G6（导入不验跨键不变量，边界）、G7（无 catch，微）。均只登记建议，不实施。

4. **证据质量**：所有关键结论带 file:line（基于统一基线 b438d6d），已验证/推测/待验证三分类清晰（§11），未把推测写成已验证。运行数据中无法获取项一律标「未获取」，未按路由 ID 前缀猜测供应商/计费主体。

---

*本报告为 M5（Qwen4-Max）独立调查成果，交 ChatGPT 统一独立审查、评分与横向比较。调查阶段只读，不进入代码实施。*