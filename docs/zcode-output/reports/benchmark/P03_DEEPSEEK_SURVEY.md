# FinanceMock P-03 会计期间管理调查报告（M1）

| 项 | 值 |
|---|---|
| 文档状态 | DRAFT v1.0（待独立审查） |
| 报告编号 | P03-M1 |
| 调查日期 | 2026-12-30 |
| 调查对象 | FinanceMock P-03 会计期间管理（路由 `/op4/settings/periods`） |
| 代码基线 | `b438d6d72d22d13c82825ca3a69ebf4499132e83`（main） |
| 执行模型 | DeepSeek-V4.1-Flash-1214（公开报告按脱敏口径只写模型名称／代号；完整路由标识与运行数据仅本地交付说明留存） |
| 调查方式 | 只读代码调查＋现有单测只读运行；未改业务代码／测试／数据；调研阶段未创建 worktree／分支（按 /survey 只读约束；发布阶段按 benchmark M1 建专属 worktree／分支） |

## 1. 模型及运行环境信息

| 项 | 记录 | 可确认程度 |
|---|---|---|
| 模型名称 | DeepSeek-V4.1-Flash-1214（benchmark M1） | 已确认（会话环境标注） |
| 实际模型 ID | 同款模型；完整路由标识含内部前缀，按公开仓库零内部信息纪律脱敏不列示，仅本地交付说明留存 | 已确认（本地）；公开报告脱敏 |
| 版本信息 | 模型返回信息中无进一步版本号可确认 | 待验证 |
| 推理配置及档位 | 未显式设置（使用默认配置） | 已确认 |
| 是否使用默认推理配置 | 是 | 已确认 |
| 实际上游供应商 | 路由 ID 不等于上游供应商，不根据前缀猜测 | 待验证 |
| 实际计费主体及渠道 | 无账单可核 | 待验证 |
| 运行环境 | linux；仓库 CharlesTsang2019/erp-finance-mock；Node ≥22／pnpm 10.32.1（项目声明）；调查工作树＝主工作树 main | 已确认 |
| 调查日期 | 2026-12-30 | 已确认 |

## 2. worktree 初始化记录

- 本次调查按 `/survey` 只读约束执行（不开分支、不建提交、不改被跟踪文件），因此**未创建专属 worktree**；在干净主工作树 `main` 只读调查，基线核验通过。
- 已核验项（2026-12-30，`git fetch origin && git status -sb` 等只读命令）：

| 检查项 | 结果 |
|---|---|
| 仓库身份 | origin＝`CharlesTsang2019/erp-finance-mock`（本仓库） |
| 统一基线存在 | `b438d6d72d22d13c82825ca3a69ebf4499132e83` 存在，`HEAD`＝`origin/main`＝基线 |
| 主仓库工作区状态 | 干净；仅既有未跟踪 `.history/` 与 `docs/zcode-output/benchmark/` |
| 目标 worktree `../finemock-bench-m1-deepseek` | 不存在（未创建） |
| 目标分支 `feat/bench-m1-deepseek` | 本地／远端均不存在 |
| 其他模型 worktree／分支 | 未触碰、未读取 |
| 实际工作目录 | 本仓库根（main，只读） |

- 说明：Git worktree 共享仓库对象库与部分仓库级配置，不是完全独立的 Git 仓库；发布阶段将按 benchmark 要求在专属 worktree／分支从基线落盘报告。

## 3. 调查范围与方法

**范围**：①页面组件与交互逻辑；②API 接口及调用链；③数据模型及 Mock 数据；④会计期间状态与状态转换；⑤期间启用规则；⑥唯一启用期间约束；⑦账套与会计期间关联；⑧页面筛选、查询、分页及异常处理；⑨新增、编辑、启用等操作完整性；⑩测试及测试覆盖；⑪现有实现与产品需求差异；⑫业务规则漏洞与边界问题。

**方法**：
- 只读源码检索与阅读（`apps/web/src/pages/FinanceMock/`、路由配置、需求与设计文档）；
- 运行既有单测（只读）：`cd apps/web && pnpm exec jest src/pages/FinanceMock/__tests__/settingsApi.test.ts` → **PASS，21/21**；
- 未做浏览器页面实测（交互行为属待验证项，交 `/verify`／手测）；未执行 SQL（无数据库）；未改任何代码／数据。
- 范围边界：年结生成下年期间、结账、反结账属 P-18 期末处理域（页面提示与需求一致），不计为 P-03 缺失。

**结论标注**：本文结论分「已验证」（有代码、测试或运行证据）、「推测」（据现有代码推断未充分验证）、「待验证」（缺信息或运行环境无法确认）。本次阅读均为代码级证据；浏览器实际交互未跑，标待验证。

## 4. 项目结构和核心调用链

### 4.1 相关文件

| 层 | 文件 | 关键位置／职责 |
|---|---|---|
| 路由 | `apps/web/config/routes.ts` | `:4` `/op4/settings/periods` → `./FinanceMock/Settings/Periods` |
| 页面 | `apps/web/src/pages/FinanceMock/Settings/Periods/index.tsx` | 期间列表＋状态筛选＋启用操作（152 行） |
| 服务 | `apps/web/src/pages/FinanceMock/services/periodApi.ts` | 列表／启用／当前期间；唯一启用切换核心 `applyEnabledPeriod`（79 行） |
| 服务 | `apps/web/src/pages/FinanceMock/services/bookApi.ts` | 账套参数 `updateBook` 共用 `applyEnabledPeriod` 同步启用期间（40 行） |
| 类型 | `apps/web/src/pages/FinanceMock/services/types.ts` | `:89` `MockPeriodStatus`；`:92-96` `MockPeriod`；`:108-133` `MockBook`；`:136-149` `BookInput` |
| 种子 | `apps/web/src/pages/FinanceMock/constants/seedSettings.ts` | `:17-32` 账套种子（`enabledPeriod: DEFAULT_PERIOD`）；`:35-42` 6 条期间种子 |
| 常量 | `apps/web/src/pages/FinanceMock/constants/index.ts` | `:19` `DEFAULT_PERIOD='2026-12'`；`:60-74` 状态标签／选项／色；`:16` 种子版本 2 |
| 存储 | `apps/web/src/pages/FinanceMock/services/storage.ts` | `:13-25` 受管键；`:33-47` `finMockLoad`；`:83-104` `finMockImport` |
| 消费方 | `apps/web/src/pages/FinanceMock/Workbench/index.tsx` | `:135-137` `currentEnabledPeriod()`＋按账套期间统计；`:41,:105,:183` `DEFAULT_PERIOD` 兜底 |
| 消费方 | `apps/web/src/pages/FinanceMock/Vouchers/index.tsx`、`VoucherFormModal.tsx` | 期间筛选／表单默认 `DEFAULT_PERIOD`；月份选择器任意可选 |
| 消费方 | `apps/web/src/pages/FinanceMock/services/voucherApi.ts` | `:70-129` `saveVoucher` 未校验期间状态 |
| 测试 | `apps/web/src/pages/FinanceMock/__tests__/settingsApi.test.ts` | `:33-78` 期间用例×4；`:80-111` 账套用例×3；`:299-304` 联动用例 |
| 契约 | `apps/web/src/pages/FinanceMock/contract/finance-openapi.json` | 仅 voucher 6 条路径，无期间端点（`contract.test.ts:40` `ALLOWED_TAGS=['voucher']`） |

### 4.2 核心调用链

```text
路由 /op4/settings/periods (config/routes.ts:4)
  └─ PeriodsPage (Settings/Periods/index.tsx:19)
       ├─ loadRows → listPeriods() (periodApi.ts:61)
       │     └─ loadPeriods() → finMockLoad('finMock.periods', SEED_SETTINGS.periods) (periodApi.ts:16-18)
       │           └─ 按 id 倒序；状态筛选在页面侧 appliedFilter 上做 (Periods:32-34)
       └─ 启用按钮（仅 status==='NOT_STARTED' 显示，ConfirmActionButton，Periods:65-73）
             └─ handleEnable → enablePeriod(row.id) (Periods:48-56; periodApi.ts:67)
                   ├─ 校验：期间存在 (70-72)、status==='NOT_STARTED' (73-76)
                   └─ applyEnabledPeriod(id) (periodApi.ts:34-47)
                         ├─ 目标→ENABLED；其余 ENABLED→NOT_STARTED (35-41)
                         ├─ savePeriods (42)
                         └─ 读账套→若 enabledPeriod≠id 则写 enabledPeriod=id + updatedAt (43-46)

BookPage (Settings/Book/index.tsx)
  ├─ 启用期间下拉选项：loadPeriods().filter(status!=='CLOSED') (Book:156-158)
  └─ updateBook({enabledPeriod}) (bookApi.ts:25-40)
        ├─ 若变更：存在性校验 (28-31)、CLOSED 拒绝 (32-34)
        └─ applyEnabledPeriod(input.enabledPeriod) (35) → 同上切换核心

Workbench (Workbench/index.tsx:132-158)
  └─ currentEnabledPeriod() (periodApi.ts:50-58)
        ├─ readBookRaw().enabledPeriod 且该期间 status==='ENABLED' → 返回其 yearMonth
        └─ 否则首个 ENABLED 的 yearMonth，否则 DEFAULT_PERIOD
  └─ 按 enabledPeriod 过滤凭证计算“借贷发生额” (145-147)
```

## 5. 已实现功能清单

| 功能 | 实现位置 | 结论 |
|---|---|---|
| 会计期间列表（倒序＝新期间在前） | `periodApi.ts:61-64`；`Periods:122-145` | 已实现（已验证） |
| 三态（未启用／已启用／已结账）标签与状态筛选 | `constants/index.ts:60-74`；`Periods:95-119,131-140` | 已实现（状态筛选为页面侧过滤，已验证） |
| 启用动作（仅未启用期间、确认弹窗） | `Periods:48-56,65-73`；`periodApi.ts:67-79` | 已实现（已验证） |
| 唯一已启用期间约束 | `periodApi.ts:34-47`（服务层单一核心） | 已实现（单测覆盖，已验证） |
| 账套启用期间同步（期间页启用↔账套改启用期间） | `periodApi.ts:43-46`；`bookApi.ts:25-40` | 已实现（单测覆盖，已验证） |
| 当前启用期间解析供工作台使用 | `periodApi.ts:50-58`；`Workbench:135-147` | 已实现（异常回退见 F-04） |
| 种子数据：6 期间（2 CLOSED／1 ENABLED／3 NOT_STARTED） | `seedSettings.ts:35-42` | 已实现（单测断言，已验证） |
| 账套参数启用期间可选范围（排除已结账） | `Book:153-161`；`bookApi.ts:28-34` | 已实现；选未启用＝隐式启用切换（见 F-05⑥） |
| 新增／编辑／删除期间；年结生成；结账／反结账 | — | 未实现；按设计归 P-18 期末处理域（页面提示 `Periods:87-92`），不属 P-03 页面缺失 |

## 6. 需求覆盖情况

需求依据：`docs/zcode-output/proposals/20261222_FINANCE_REQUIREMENTS_SPEC_v1.md:216-220` §5.1 账套与期间；产品路线图 `docs/product/FINANCEMOCK_PRODUCT_ROADMAP_v1.0.md:385-399`（批次 4 验收仅要求会计期间状态可展示）；D1 页面映射 `P-03 会计期间 F-2-02`；D3 交付报告 §3 P-03 范围。

| 需求／期望 | 现状 | 覆盖判定 | 证据 |
|---|---|---|---|
| 期间状态：未启用、已启用、已结账 | 三态类型定义、种子与展示齐备；`CLOSED` 只能由种子／导入产生，无结账入口（P-18） | 已满足（展示口径） | `types.ts:89-96`；`seedSettings.ts:35-42`；`Periods:131-140` |
| 期间列表、按状态筛选 | 列表倒序；页面侧按状态过滤 | 已满足 | `periodApi.ts:61-64`；`Periods:95-119` |
| 期间启用动作 | 仅 `NOT_STARTED` 显示启用；确认弹窗；成功/失败提示 | 已满足 | `Periods:48-56,65-73`；`periodApi.ts:67-79` |
| 唯一启用期间约束 | `applyEnabledPeriod` 保证至多一个 `ENABLED`；账套启用期间随之同步 | 已满足（正常路径） | `periodApi.ts:34-47`；`settingsApi.test.ts:56-77` |
| 账套与期间关联 | 账套可改启用期间（必须存在且非 `CLOSED`，选未启用即启用切换）；期间启用同步写账套 | 已满足 | `bookApi.ts:25-40`；`Book:153-161` |
| 年结后一键生成下年 12 个期间 | 未实现，归 P-18／F-3-15（年结） | 不在 P-03 范围 | 需求 `:219`；`Periods:87-92`；路线图 `:174` |
| 结账／反结账 | 未实现，归 P-18（F-3-12～F-3-14） | 不在 P-03 范围 | `Periods:16-18,91`；D3 交付报告 §3 |
| **凭证、单据日期必须在已启用且未结账的期间内** | **未校验**：`saveVoucher` 无期间状态校验；表单任意选月且默认硬编码 `DEFAULT_PERIOD` | **未覆盖（缺口，跨 P-03／P-12）** | 需求 `:220`；`voucherApi.ts:70-129`；`VoucherFormModal.tsx:76,146,196-201`；`Vouchers/index.tsx:232` |
| 期间页面新增／编辑／删除 | 需求未要求由页面手工增删（年结生成）；页面无此动作 | 不构成缺失 | `Periods:15-18` |

## 7. 发现的问题及优先级

优先级口径：**P1**＝违反明确业务规则、应尽快处理；**P2**＝一致性／健壮性／数据边界缺口，建议修复；**P3**＝体验／规范小问题；**口径待确认**＝演示假设需产品确认；**架构现状**＝已知后置项。

### F-01（P1，已验证代码级）期间状态规则未在凭证链路执行
- **证据**：需求 `docs/zcode-output/proposals/20261222_FINANCE_REQUIREMENTS_SPEC_v1.md:220`「凭证、单据日期必须在已启用且未结账的期间内」；`services/voucherApi.ts:70-129` 的 `saveVoucher` 只校验分录非空、借贷平衡、科目合规（71-83），全程未读期间列表、未校验 `input.period` 存在或 `status==='ENABLED'`，也未校验 `voucherDate` 所属月份与 `period` 一致。新建（115-128）与编辑草稿（93-114）均直接写入 `input.period || DEFAULT_PERIOD`（104、119）。`Vouchers/VoucherFormModal.tsx:196-201` 的「会计期间」是任意月份 `ProFormDatePicker`，无禁用／可选范围限制。
- **影响**：可在 `CLOSED`（如 2026-11）或 `NOT_STARTED`／不存在的期间保存／修改凭证；可建出日期月份与期间不一致的凭证；期间控制形同虚设。
- **可信度**：已验证（代码级）；浏览器交互未实测（待验证）。

### F-02（P2，已验证代码级）默认期间硬编码 `DEFAULT_PERIOD`，不跟随当前启用期间
- **证据**：`constants/index.ts:19` `DEFAULT_PERIOD='2026-12'`；`VoucherFormModal.tsx:76` 新建默认 `dayjs("${DEFAULT_PERIOD}-01")`，`:146` 缺省兜底 `DEFAULT_PERIOD`；`Vouchers/index.tsx:232` 期间筛选 `initialValue` 同为 `DEFAULT_PERIOD`；`voucherApi.ts:104,119` 缺省兜底 `DEFAULT_PERIOD`。对照 `Workbench/index.tsx:135-137` 已动态使用 `currentEnabledPeriod()`。启用新期间（如 2027-01）后原 2026-12 变为 `NOT_STARTED`，但凭证新建/筛选仍默认 2026-12。
- **影响**：用户启用新期间后新建凭证默认落入停用期间（叠加 F-01 可直接保存）；筛选默认看不到新期间凭证，口径与工作台分裂。
- **可信度**：已验证（代码级）。

### F-03（P2，已验证代码级）种子版本机制未生效
- **证据**：`constants/index.ts:16` 定义 `FIN_MOCK_SEED_VERSION=2`；`services/storage.ts:16,58-68` 仅在 `finMockReset` 写入版本标记，`:94` 导入时要求存在；`finMockLoad`（`:33-47`）只判断 missing/JSON 损坏，**从不比较**已存版本；全仓无其他比对点（grep 确认）。
- **影响**：种子结构演进（如 D3 升 2）不会让已有 localStorage 业务键重灌；期间／账套等存量数据会停留在旧结构，直到用户手动「重置演示数据」或清站点数据。
- **可信度**：已验证（代码级）。

### F-04（P2/P3，已验证代码级）异常数据与备份导入无结构／一致性校验
- **证据**：`storage.ts:83-103` `finMockImport` 仅校验顶层对象与 `finMock.__seedVersion` 存在，随后清键并原样恢复任意 `finMock.*` 值（98-103），不校验期间数组形状、唯一 `ENABLED`、账套 `enabledPeriod` 指向有效性。`finMockLoad` 不校验 JSON 形状；若 `finMock.periods` 为 `{}` 等，`loadPeriods().map(...)`／`[...loadPeriods()]` 将抛 TypeError。`periodApi.ts:50-58` `currentEnabledPeriod()` 在失配时静默回退：首个 `ENABLED` 或 `DEFAULT_PERIOD`（可能本身已 `CLOSED` 或不存在）；工作台 `Workbench:137` 用 `find(p=>p.yearMonth===enabledPeriod)` 可能得到 `undefined`，卡片退回 `DEFAULT_PERIOD` 展示（`Workbench:41,105,183`）。
- **影响**：导入野数据／本地存储被外部改写后，不变量可被破坏且无提示；工作台显示的可能不是真实启用期间。
- **可信度**：已验证（代码级）；异常注入未实测。

### F-05（P3，已验证代码级）Periods 页面规范与健壮性小问题
1. `Periods/index.tsx:50` `handleEnable` 用 `res.code === 200`，未用 `isBizSuccess` 统一成功集（`mockApi.ts:24-27` 为 200/201/0）；D3 F-03 修复报告称「新增页面 0 处散写残留」，实测 Settings 域仍有 9 处 `res.code === 200`（Periods 1／AuxDims 3／CashFlowItems 2／Subjects 3），与报告描述有出入（规范偏差，当前 mock 仅返回 200/500 故功能等价）。
2. `loadRows`（`Periods:26-42`）只有 `try/finally` 无 `catch`；`handleEnable`（48-56）无异常捕获——存储写入抛错时无错误提示且可能遗留 loading 状态（demo 场景概率低）。
3. `ProTable` `pagination={false}`（`Periods:144`）；年结生成后期间数量逐年增长（每年 12 条），将全量渲染无分页。
4. 状态筛选在页面侧 `applyFilter` 后过滤（`Periods:29-34`），而非服务入参（`listPeriods()` 无 filter 参数），与其他设置域 API 风格不一致；数据量大时无效。
5. 启用确认按钮无在途禁用；120ms mock 延迟内可再次点击（第二次会返回业务失败提示「只有未启用的期间才能启用」）；`ConfirmActionButton` 无 loading 态。
6. `BookPage` 启用期间下拉包含 `NOT_STARTED`（`Book:156-158`）；选择后即隐式启用并停用原期间（`bookApi.ts:27-36`），但页面无确认弹窗、提示语仅「仅未结账期间可选」（`Book:160`），未说明会切换原启用期间。
- **可信度**：已验证（代码级）。

### F-06（P3／口径待确认，已验证代码级）启用顺序与历史状态语义
- **证据**：`periodApi.ts:7-13` 注释与 `Periods:69,91` 提示明确为演示口径：启用新期间时原已启用期间自动回 `NOT_STARTED`；`applyEnabledPeriod`（34-47）对任何传入 id 只把目标置 `ENABLED`，其余 `ENABLED` 一律降为 `NOT_STARTED`；不校验时间顺序（可先启用 2027-03 再回 2027-01，或跳跃启用）；原启用期间的「曾启用」历史不保留。需求未规定启用顺序。
- **影响**：若按真实会计口径要求按序启用／不可回退，本实现不满足；若按演示口径则可接受（建议维持）。
- **可信度**：已验证（代码级事实）；是否业务缺陷取决于口径（待确认）。

### F-07（架构现状，已验证）P-03 尚无接口契约与生成 Service
- **证据**：`contract/finance-openapi.json` paths 仅 6 条 vouchers 端点（`/api/finance/vouchers…`），无期间／账套端点；`contract.test.ts:40` `ALLOWED_TAGS=['voucher']`；`services/finance/` 生成物仅 `voucher.ts`；P-03 走手写 localStorage 服务 `periodApi.ts`。D3 交付报告 §2 明确四层迁移留待前置批次 1～2。
- **影响**：不构成当前功能缺陷，但契约单一事实源与后续 HTTP mock／迁移尚未覆盖 P-03。

### F-08（P3，已验证代码级）`applyEnabledPeriod` 自身无校验；`updateBook` 同值跳过校验
- **证据**：`periodApi.ts:30` 注释「启用切换核心（无校验，调用方先把关）」；`applyEnabledPeriod` 导出（34），目前仅 `enablePeriod`（67-79，拒绝非 `NOT_STARTED`）与 `updateBook`（`bookApi.ts:27-35`，拒绝不存在／`CLOSED`）调用。`bookApi.ts:27` 当 `input.enabledPeriod === original.enabledPeriod` 时跳过校验；若异常数据把账套 `enabledPeriod` 设为 `CLOSED` 期间，后续仅改其他参数不会纠正。
- **影响**：内部当前调用路径安全；若未来新增调用方漏校验可能破坏不变量；异常账套状态无法经更新路径自愈。
- **可信度**：已验证（代码级）。

## 8. 业务规则与边界分析

1. **状态与转换**
   - `NOT_STARTED → ENABLED`：`enablePeriod`（校验仅 `NOT_STARTED`）或 `updateBook` 改 `enabledPeriod`（校验存在且非 `CLOSED`，选 `NOT_STARTED` 即隐式启用）。
   - `ENABLED → NOT_STARTED`：被新的启用期间切换时由 `applyEnabledPeriod` 降级（演示口径；历史不保留）。
   - `CLOSED`：种子仅有 2026-10／2026-11；P-03 无结账／反结账入口（P-18 域）。`enablePeriod` 对 `CLOSED` 以「只有未启用的期间才能启用」拒绝（`periodApi.ts:74-76`）；`updateBook` 对 `CLOSED` 以「已结账期间不能设为启用期间」拒绝（`bookApi.ts:32-34`）。
2. **唯一启用期间不变量**：正常路径由 `applyEnabledPeriod` 单一核心维护（目标启用、所有其他 `ENABLED`→`NOT_STARTED`、账套 `enabledPeriod` 同步），`settingsApi.test.ts:56-77` 覆盖单次切换与连续切换；`bookApi.updateBook` 联动用例 `:102-110,299-304`。异常／导入路径可破坏（F-04、F-08）。
3. **启用顺序与重复启用**：无顺序约束；重复启用当前已启用期间被 `enablePeriod` 以 `status !== NOT_STARTED` 拒绝；`updateBook` 传相同值直接跳过。
4. **账套与期间关联**：账套页启用期间切换与期间页启用共用 `applyEnabledPeriod`；账套 `updatedAt` 在期间页启用同步时被改写（`periodApi.ts:45`），`updateBook` 随后再次写 `updatedAt`（`bookApi.ts:37-38`）；两次独立 `localStorage.setItem` 非事务，极端失败可部分写入（demo 可接受）。
5. **当前期间解析与兜底**：`currentEnabledPeriod` 优先账套启用期间且要求对应 `ENABLED`，否则首个 `ENABLED`，否则 `DEFAULT_PERIOD`；`WorkbenchChecklistCard` 用传入 `period`（找不到则 `DEFAULT_PERIOD` 兜底）过滤凭证计算已审核／已过账检查。正常种子与切换路径下与账套一致。
6. **凭证期间控制边界**：`voucherApi.saveVoucher` 不校验期间状态与日期归属；`listVouchers` 仅做 `v.period === filter.period` 等值过滤（`voucherApi.ts:47-49`）；红冲沿用原凭证 `period`（`:192`）；期间被停用不影响已有凭证（`periodApi.ts:12` 演示口径）。F-01／F-02 为最主要的边界缺口。
7. **数据与存储边界**：localStorage 整键覆盖、无合并、后写者胜（`storage.ts:6`）；`finMockLoad` 仅捕获 JSON 解析异常不校验结构；`finMockImport` 仅检查 `__seedVersion` 存在；种子版本不触发重灌（F-03）。演示数据重置清空 `finMock.*` 后惰性重灌种子（`storage.ts:57-68`；`Workbench:164-168`）。
8. **筛选／查询／分页／异常**：列表由 `listPeriods` 倒序返回全部；页面内存过滤状态；无分页；加载无 error 分支；启用操作无 loading 防重；接口 120ms 延迟（`mockApi.ts:4`）。

## 9. 测试覆盖情况

### 9.1 现有测试（已运行验证）
- 命令：`cd apps/web && pnpm exec jest src/pages/FinanceMock/__tests__/settingsApi.test.ts` → **21 passed, 21 total**（2026-12-30，基线 `b438d6d`）。
- 期间域用例（`settingsApi.test.ts:33-78`）：
  1. `:34-42` 种子期间：6 条、2026-10/11 已结账、2026-12 已启用、`currentEnabledPeriod()`＝2026-12；
  2. `:44-54` 仅未启用可启用；重复启用／已结账／不存在返回 500；
  3. `:56-66` F-01 启用新期间自动停用原期间、唯一 `ENABLED`、账套同步；
  4. `:68-77` 连续切换保持单 `ENABLED` 不变量。
- 账套域与联动（`:80-111,299-304`）：种子账套、启用期间必须存在且未结账、账套改启用期间＝启用切换、启用与账套联动回读。

### 9.2 覆盖缺口
| 缺口 | 说明 |
|---|---|
| Periods 页面组件测试 | `__tests__/` 下无 Periods 页面测试：筛选／重置、按钮仅未启用显示、确认启用成功／失败提示、loading、刷新后列表变化均无测试 |
| `currentEnabledPeriod` 异常分支 | 账套期间与期间状态失配、多个 `ENABLED`、无 `ENABLED`、`DEFAULT_PERIOD` 已结账等回退分支无测试 |
| 存储损坏／导入边界 | `finMockLoad` 形状异常、`finMockImport` 写入不一致期间／账套、（F-03）种子版本比对无测试 |
| 凭证期间规则 | 因规则未实现，无对应测试（F-01）；无 `voucherApi.saveVoucher` 期间校验用例 |
| `applyEnabledPeriod` 直接调用 | 无对无校验核心的边界测试 |
| 页面交互实测 | 无浏览器实测记录（待 `/verify`／手测） |

## 10. 改进建议及实施优先级

| 优先级 | 建议 | 涉及文件 | 备注 |
|---|---|---|---|
| P1 | 在 `saveVoucher`（新建／编辑）校验 `input.period` 存在且 `status==='ENABLED'`，并校验 `voucherDate` 的 `YYYY-MM` 与期间一致或落在已启用未结账期间；表单期间选择限制为已启用期间、默认取 `currentEnabledPeriod()`；筛选默认跟随当前启用期间 | `voucherApi.ts:70-129`、`VoucherFormModal.tsx:76,146,196-201`、`Vouchers/index.tsx:232`、`periodApi.ts`（导出／复用） | 跨 P-03／P-12；建议另立实施批；需评估存量草稿处理，风险 R2 |
| P2 | `finMockLoad` 校验种子版本并触发重灌；`finMockImport` 增加期间数组／唯一 ENABLED／账套 enabledPeriod 一致性校验；`currentEnabledPeriod` 异常兜底显式化并提示 | `storage.ts:33-47,83-104`、`periodApi.ts:50-58` | 影响面广（所有设置域共用存储基座），另立批 |
| P2 | 补测试：Periods 页面组件测试、`currentEnabledPeriod` 异常分支、导入异常数据、凭证期间校验 | `__tests__/` | 随对应实施批 |
| P3 | Periods 页统一 `isBizSuccess`、`loadRows` 加 catch、启用按钮在途禁用、分页策略、筛选参数化；Book 页隐式启用加说明／确认；`applyEnabledPeriod` 内部自校验 | `Periods/index.tsx:26-56,144`、`Book/index.tsx:153-161`、`periodApi.ts:34-47` | 低风险打磨 |
| 中期 | P-03 期间端点纳入 `finance-openapi.json` 契约，随前置批次 1～2 做四层迁移（`periodApi` → 生成 Service＋mock 处理器） | `contract/finance-openapi.json`、`services/finance/` | 不在本任务范围 |
| 非目标 | 年结生成期间、结账、反结账（P-18 期末处理域） | — | 不归入 P-03 |

## 11. 已验证、推测、待验证事项

**已验证（代码级／测试运行）**
- P-03 页面、服务、种子、路由、类型与测试存在且调用链如 §4；`settingsApi.test.ts` 21/21 通过。
- 实现功能：列表倒序、状态筛选（页面侧）、三态展示、仅未启用可启用、确认弹窗、唯一 `ENABLED` 不变量、账套启用期间同步、工作台当前期间解析。
- F-01～F-08 的代码事实：`saveVoucher` 无期间校验；默认期间硬编码；种子版本不比对；导入无结构校验；`currentEnabledPeriod` 回退；`Periods` 页 `code===200`、无 catch／分页／在途禁用；`applyEnabledPeriod` 无内部校验；openapi 无期间端点。
- 需求 §5.1 第 3 条与现有凭证链路存在缺口；年结／结账／反结账未实现且按范围归 P-18。

**推测**
- 启用新期间后用户新建凭证默认落入原期间（2026-12，已 `NOT_STARTED`），从 `VoucherFormModal.tsx:76` 默认值与 `periodApi.ts:35-41` 推断，未在浏览器实测。
- 若 localStorage 中存在手工导入的不一致数据，工作台显示的当前期间可能与实际状态不符；依据 `currentEnabledPeriod` 与 `Workbench:137` 代码推断，未注入实测。

**待验证**
- 浏览器页面实际交互表现（筛选／启用确认／提示／刷新／双击）：待 `/verify` 或人工手测。
- 模型版本号、上游供应商、计费主体与渠道：无法从环境确认，标待验证。
- 运行数据（Token、费用、限流、重试、排队、超时、工具调用次数）：未获取。

## 12. Token、费用和运行效率记录

| 项 | 记录 |
|---|---|
| 会话创建时间 | 未获取 |
| 调查实际开始时间 | 未获取（2026-12-30，本会话内；未精确记录） |
| 调查结束时间 | 未获取（2026-12-30） |
| 输入 Token | 未获取 |
| 输出 Token | 未获取 |
| 缓存 Token | 未获取 |
| 实际费用或估算费用 | 未获取（不估算、不冒充账单） |
| 工具调用次数 | 未获取（未由环境统计提供） |
| 限流情况 | 未获取 |
| 重试次数 | 未获取 |
| 排队时间 | 未获取 |
| 超时情况 | 未获取 |
| 人工干预次数及原因 | 0（调研阶段仅接收启动指令；无返工干预） |

说明：不能确认的数据按「未获取」记录；模型路由 ID 不等于上游供应商或计费主体；未将排队或会话并存情况描述为并行执行。

## 13. 关键原始证据

### 13.1 `services/periodApi.ts`（关键片段）
```ts
// L34-47 唯一启用切换核心（无校验，调用方先把关）
export function applyEnabledPeriod(id: string): void {
  const next = loadPeriods().map((p): MockPeriod => {
    if (p.id === id) return { ...p, status: 'ENABLED' };
    const status: MockPeriodStatus = p.status === 'ENABLED' ? 'NOT_STARTED' : p.status;
    return { ...p, status };
  });
  savePeriods(next);
  const book = loadBookRaw();
  if (book.enabledPeriod !== id) {
    finMockSave(FIN_MOCK_KEYS.book, { ...book, enabledPeriod: id, updatedAt: nowString() });
  }
}
// L50-58 当前期间＝账套启用期间（异常态回退首启/默认）
export function currentEnabledPeriod(): string {
  const bookPeriod = loadBookRaw().enabledPeriod;
  const list = loadPeriods();
  const hit = list.find((p) => p.id === bookPeriod && p.status === 'ENABLED');
  if (hit) return hit.yearMonth;
  return list.find((p) => p.status === 'ENABLED')?.yearMonth ?? DEFAULT_PERIOD;
}
// L67-79 启用期间：仅 NOT_STARTED 可启用
export async function enablePeriod(id: string): Promise<ApiRes<MockPeriod>> {
  const list = loadPeriods();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return withDelayError('期间不存在或已被重置');
  const hit = list[idx];
  if (hit.status !== 'NOT_STARTED') return withDelayError('只有未启用的期间才能启用');
  applyEnabledPeriod(id);
  return withDelay(loadPeriods().find((p) => p.id === id) as MockPeriod);
}
```

### 13.2 `Settings/Periods/index.tsx`（关键片段）
```ts
// L48-56 启用处理（使用 res.code === 200）
const handleEnable = async (row: MockPeriod) => {
  const res = await enablePeriod(row.id);
  if (res.code === 200) { message.success(`期间 ${row.yearMonth} 已启用`); loadRows(); }
  else { message.error(res.message); }
};
// L65-74 仅 NOT_STARTED 显示启用按钮
if (record.status === 'NOT_STARTED') {
  doms.push(<ConfirmActionButton key="enable"
    title={`确认启用期间 ${record.yearMonth}？将自动停用原已启用期间（演示口径）`}
    label="启用" onConfirm={() => handleEnable(record)} />);
}
// L91 页面提示：期间由年结一键生成（期末处理模块上线后提供）；结账/反结账属期末处理域…
// L144 pagination={false}
```

### 13.3 `services/bookApi.ts:25-40`（启用期间校验）
```ts
export async function updateBook(input: BookInput): Promise<ApiRes<MockBook>> {
  const original = loadBook();
  if (input.enabledPeriod && input.enabledPeriod !== original.enabledPeriod) {
    const period = loadPeriods().find((p) => p.id === input.enabledPeriod);
    if (!period) return withDelayError('启用期间不存在，请先在会计期间中生成');
    if (period.status === 'CLOSED') return withDelayError('已结账期间不能设为启用期间');
    applyEnabledPeriod(input.enabledPeriod);
  }
  const updated: MockBook = { ...loadBook(), ...input, updatedAt: nowString() };
  finMockSave(FIN_MOCK_KEYS.book, updated);
  return withDelay(updated);
}
```

### 13.4 类型与种子
- `types.ts:89` `export type MockPeriodStatus = 'NOT_STARTED' | 'ENABLED' | 'CLOSED';`
- `types.ts:92-96` `interface MockPeriod { id: string; yearMonth: string; status: MockPeriodStatus; }`
- `seedSettings.ts:35-42`：6 条种子，`2026-10`/`2026-11`＝`CLOSED`，`2026-12`＝`ENABLED`，`2027-01`～`2027-03`＝`NOT_STARTED`；`seedSettings.ts:22` 账套 `enabledPeriod: DEFAULT_PERIOD`。
- `constants/index.ts:16` `FIN_MOCK_SEED_VERSION = 2`；`:19` `DEFAULT_PERIOD = '2026-12'`。

### 13.5 凭证链路缺口（F-01／F-02）
- `voucherApi.ts:70-129` `saveVoucher`：仅校验分录非空、借贷平衡、科目合规；新建/编辑写入 `period: input.period || DEFAULT_PERIOD`（104、119）；无期间状态或日期校验。
- `VoucherFormModal.tsx:76` `period: dayjs("${DEFAULT_PERIOD}-01")`；`:146` `period: values.period ? dayjs(values.period).format('YYYY-MM') : DEFAULT_PERIOD`；`:196-201` 「会计期间」月选择器仅 `required`。
- `Vouchers/index.tsx:232` `<Form.Item name="period" label="期间" initialValue={dayjs("${DEFAULT_PERIOD}-01")}>`。
- 需求 `docs/zcode-output/proposals/20261222_FINANCE_REQUIREMENTS_SPEC_v1.md:220`：「凭证、单据日期必须在已启用且未结账的期间内。」

### 13.6 存储与测试证据
- `storage.ts:33-47` `finMockLoad` 仅捕获异常并重灌种子，不与 `FIN_MOCK_SEED_VERSION` 比对；`:83-103` `finMockImport` 仅校验顶层与 `__seedVersion` 后整包替换。
- 单测运行：`cd apps/web && pnpm exec jest src/pages/FinanceMock/__tests__/settingsApi.test.ts` →
  `PASS src/pages/FinanceMock/__tests__/settingsApi.test.ts`；`Test Suites: 1 passed, 1 total`；`Tests: 21 passed, 21 total`。
- 期间用例位置：`settingsApi.test.ts:33-78`（4 例）；账套 3 例 `:80-111`；联动 1 例 `:299-304`；`__tests__/` 无 Periods 页面组件测试文件。

## 14. 最终调查结论

1. **P-03 页面与基础服务已按 D3 范围实现且核心路径可用**：期间列表、三态展示、状态筛选、仅未启用可启用、确认弹窗、唯一已启用期间不变量、账套启用期间同步、工作台当前期间解析均存在，服务层有 7 例期间／账套相关单测覆盖（该测试文件 21/21 通过）。
2. **相对完整需求仍存在跨域缺口**：需求 §5.1「凭证、单据日期必须在已启用且未结账的期间内」在凭证链路未落地（F-01），且默认期间硬编码 `DEFAULT_PERIOD` 不跟随当前启用期间（F-02）；这是当前最值得优先处理的问题，建议另立实施批跨 P-03／P-12 修复。
3. **健壮性与边界风险**：种子版本比对未生效（F-03）、导入／本地存储无结构与一致性校验（F-04）、`applyEnabledPeriod` 依赖调用方把关（F-08）；演示场景可接受但应登记。
4. **页面级小问题**：`Periods` 页成功判定、异常捕获、分页、筛选方式、按钮在途保护、账套页隐式启用提示（F-05）；无 Periods 页面组件测试与异常分支测试（§9）。
5. **范围边界**：年结生成期间、结账、反结账属 P-18 期末处理域；P-03 尚无 openapi 契约端点，属四层迁移后置项（F-07）。
6. **若仅按产品路线图 §6.6 批次 4 的「会计期间状态可展示」验收口径**，现有实现基本满足；若按需求 §5.1 的期间控制口径，则属部分实现，需按 F-01／F-02 补齐。**建议的延伸调查需求**：P-12 凭证管理对期间规则的落地（保存／编辑／红冲的期间校验、默认期间跟随当前启用期间、切换后存量草稿处理）。

**结论可信度**：以上代码与测试事实为「已验证（代码级／运行）」；浏览器交互、上游模型与运行数据为「待验证／未获取」，已在 §11／§12 标注。
