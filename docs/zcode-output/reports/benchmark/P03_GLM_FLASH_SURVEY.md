# FinanceMock 六模型独立实测 — P-03 会计期间管理调查报告（M2）

| 项 | 值 |
|---|---|
| 报告编号 | P03_GLM_FLASH_SURVEY |
| 执行模型 | M2＝GLM-5.3-Flash |
| 统一代码基线 | `b438d6d72d22d13c82825ca3a69ebf4499132e83`（main 合并提交 `Merge pull request #28`） |
| 调查对象 | FinanceMock P-03 会计期间管理 |
| 专属分支 | `feat/bench-m2-glm-flash` |
| 专属 worktree | `../finemock-bench-m2-glm-flash` |
| 报告日期 | 2026-12-30 |
| 状态 | 调查完成，报告已推送至专属分支并建 OPEN PR（不合并），待统一独立审查 |

---

## 1. 模型及运行环境信息

| 项 | 记录 |
|---|---|
| 模型名称 | GLM-5.3-Flash |
| 实际使用的模型 ID | 会话配置为 `uni-ai/ZHIPU/GLM-5.3-Flash`（任务书 M2 行指定）。运行时标识中可确认供应商段 `ZHIPU` 与模型段 `GLM-5.3-Flash`；标识中的实例哈希段无法解读，如实记录 |
| 可确认的版本信息 | 无法从模型返回信息确认更细的版本号/快照日期——**待验证** |
| 推理配置及档位 | 默认推理档（会话未显式指定推理档位；项目规程对「快模型」角色亦约定保持默认档） |
| 是否使用默认推理配置 | 是 |
| 实际上游供应商 | 无法确认——**待验证**（模型路由 ID 不等于实际上游供应商，不据 ID 前缀猜测） |
| 实际计费主体及计费渠道 | 无法确认——**未获取** |
| 宿主环境 | ZCode CLI（Linux x64，bash）；Node ≥ 22、pnpm 10（仓库 `packageManager` 固定）；本调查为只读静态调查＋既有单测运行，未启动开发服务、未构建产物 |

## 2. worktree 初始化记录

初始化顺序说明（如实登记）：本会话按「先只读调研、后落盘发布」的两段流程执行。初步调查在主工作树以只读方式完成——主工作树 HEAD 与统一基线为**同一提交**（`b438d6d72d22d13c82825ca3a69ebf4499132e83`），检出内容与专属 worktree 完全等价；专属 worktree 在报告落盘前创建，§13 全部关键证据行已在 worktree 内逐条复核（复核方式＝对 worktree 检出文件按行号重读比对）。

初始化步骤与核验结果：

| 步骤 | 命令/动作 | 结果 |
|---|---|---|
| 1. 仓库身份 | `git remote get-url origin` | 确认指向本公开仓库 `CharlesTsang2019/erp-finance-mock`（SSH 形式远端地址）✓ |
| 2. 基线存在性 | 以 `b438d6d72d22d13c82825ca3a69ebf4499132e83` 创建 worktree 成功 | 基线提交存在 ✓ |
| 3. 主工作树状态 | `git fetch origin && git status -sb` | `## main...origin/main`（持平）、工作树干净（仅两个本地未跟踪目录，均不入库）✓ |
| 4. 目标冲突检查 | `git worktree list`、`git branch -a` | `finemock-bench-m2-glm-flash` 目录与 `feat/bench-m2-glm-flash` 分支均不存在 ✓ |
| 5. 创建 | `git worktree add ../finemock-bench-m2-glm-flash -b feat/bench-m2-glm-flash b438d6d72d22d13c82825ca3a69ebf4499132e83` | 成功 |
| 6. 结果核验 | `git status -sb`、`git rev-parse HEAD` | `## feat/bench-m2-glm-flash`（干净）；HEAD＝`b438d6d72d22d13c82825ca3a69ebf4499132e83`，与统一基线全等 ✓ |
| 7. 本地排除文件识别 | `.git/info/exclude` 排除的本地规程文件不出现在 worktree（已实测 `AGENTS.md` 在 worktree 中不存在） | 符合预期；调查所需规程在会话内加载，不影响调查与报告 ✓ |

未发生任务书 §3.2 所列任何异常；未使用任何绕过手段；未回退主工作区执行落盘操作。

## 3. 调查范围与方法

**范围**：任务书 §4 所列十二项——页面组件与交互、API 与调用链、数据模型与 Mock 数据、期间状态与转换、启用规则、唯一启用约束、账套关联、筛选查询分页异常处理、操作完整性、测试覆盖、需求差异、业务规则漏洞与边界。

**方法**（全部只读）：

1. 静态代码走读：页面 → 服务层 → 存储基座 → 常量/种子 → 类型定义，逐文件按行号读。
2. 调用链追踪：`git grep` 全前缀检索期间 API 的全部消费方（含跨域：工作台、账套、凭证域）。
3. 契约枚举：以脚本解析 `contract/finance-openapi.json` 的 `paths` 全清单。
4. 需求源对照：产品路线图 v1.0（批次 4 验收）、D1 页面映射报告 v2、D2 开发排期 v1.2。
5. 既有单测实测运行：`pnpm exec jest src/pages/FinanceMock/__tests__/settingsApi.test.ts`（21/21 通过）。
6. 路由与配置核对：`apps/web/config/routes.ts`。

**明确未做**：浏览器页面实测（本阶段为只读调查，页面验证不在本任务范围）；未读取其他模型的调查报告、中间结果与 PR（任务书 §9 独立性要求）；未修改任何业务代码或测试代码。

## 4. 项目结构和核心调用链

### 4.1 P-03 相关文件清单（前缀 `apps/web/src/pages/FinanceMock/`）

| 文件 | 行数 | 职责 |
|---|---|---|
| `Settings/Periods/index.tsx` | 152 | 页面：列表＋状态过滤＋启用动作 |
| `services/periodApi.ts` | 79 | 期间服务：列表/启用/当前期间/共享切换核心 |
| `services/bookApi.ts` | 40 | 账套服务：updateBook 含启用期间一致性切换 |
| `services/types.ts` | 330 | `MockPeriodStatus`/`MockPeriod`/`MockBook` 类型（:89-115） |
| `services/storage.ts` | 104 | localStorage 基座（`finMock.periods`/`finMock.book` 键） |
| `constants/index.ts` | — | `DEFAULT_PERIOD`（:19）、状态标签/选项/颜色（:60-72） |
| `constants/seedSettings.ts` | 148 | 种子期间 6 条（:35 起）、种子账套（enabledPeriod＝默认期间，:22） |
| `__tests__/settingsApi.test.ts` | 305 | 期间/账套等 settings 域单测 |

路由：`apps/web/config/routes.ts:4` → `{ path: '/op4/settings/periods', name: '会计期间', component: './FinanceMock/Settings/Periods' }`。

### 4.2 核心调用链

```text
PeriodsPage（Settings/Periods/index.tsx）
  ├─ listPeriods() ──► loadPeriods() ──► finMockLoad('finMock.periods', 种子) ──► localStorage
  └─ enablePeriod(id) ──► 校验（存在/未启用）──► applyEnabledPeriod(id) ──┬─► 重写 finMock.periods
                                                                         └─► 同步 finMock.book.enabledPeriod
BookPage → updateBook(input) ──► 校验（存在/未结账）──► applyEnabledPeriod(input.enabledPeriod)   （共用同一核心）
WorkbenchPage → currentEnabledPeriod() ──► 账套启用期间 → 任一 ENABLED → DEFAULT_PERIOD（三级回退）
VoucherFormModal / VouchersPage（凭证域）──► 仅消费常量 DEFAULT_PERIOD，不消费期间状态（见 §7-P1）
```

### 4.3 契约现状

`contract/finance-openapi.json` 全部 7 条路径均为凭证域（`/api/finance/vouchers` 及子资源），**无任何会计期间端点**。settings 域服务（含 periodApi）为手写 mock 服务层，与 D2 排期 v1.2 批次 4 计划的「settings 域契约＋处理器」存在已登记的偏差（D3 交付报告 §2 如实登记四层架构落地物属缺口）——见 §7-P2-b。

## 5. 已实现功能清单

| # | 功能 | 证据 | 分类 |
|---|---|---|---|
| 1 | 期间列表（期间/状态/操作三列，`rowKey=id`） | `Settings/Periods/index.tsx:122-145` | 已验证 |
| 2 | 列表倒序（新期间在前，`id` 字典序） | `services/periodApi.ts:61-64`；单测断言 `res.data[0].id==='2027-03'`（test:35-37） | 已验证 |
| 3 | 状态三态标签（未启用/已启用/已结账）＋颜色 | `constants/index.ts:60-72`；页面 `:131-140` | 已验证 |
| 4 | 状态过滤（Select＋查询/重置；客户端过滤） | 页面 `:95-119、26-42` | 已验证 |
| 5 | 启用动作（仅 NOT_STARTED 显示，二次确认弹窗） | 页面 `:58-83`（`:65` 状态判断；ConfirmActionButton） | 已验证 |
| 6 | 启用规则（仅未启用可启用；已启用/已结账/不存在返回 500 业务失败信封） | `services/periodApi.ts:67-79`；单测 test:44-54 | 已验证 |
| 7 | 唯一启用期间约束（启用新期间自动停用原期间）＋账套启用期间同步 | `services/periodApi.ts:34-47`；单测 test:56-77 | 已验证 |
| 8 | 账套侧启用期间切换（选未启用期间＝隐式启用；已结账被拒） | `services/bookApi.ts:25-40`；单测 test:90-111 | 已验证 |
| 9 | 当前启用期间三级回退读取 | `services/periodApi.ts:50-58` | 已验证（回退分支逻辑走读；直接单测未见，见 §9） |
| 10 | 工作台按当前启用期间统计借贷发生额＋期末检查提醒 | `Workbench/index.tsx:135-150` 区域 | 已验证 |
| 11 | 存储缺失/损坏回种子 | `services/storage.ts:33-45` | 已验证 |
| 12 | 域边界提示（年结生成期间、结账/反结账属期末处理域，页面留说明） | 页面 `:87-92` Alert；`services/periodApi.ts:7-13` 头注 | 已验证 |

## 6. 需求覆盖情况

需求源：`docs/product/FINANCEMOCK_PRODUCT_ROADMAP_v1.0.md`（P-03＝基础设置域、F-2-02、P1；批次 4 范围含 P-03）；D1 页面映射 v2（P-03＝一期、待建设、mock/settings 域）；D2 排期 v1.2 批次 4（P-03 会计期间（状态展示））。

| 需求口径 | 实现状态 | 依据 |
|---|---|---|
| 批次 4 验收「页面可浏览」 | 满足 | 列表＋过滤（§5-1/2/3/4） |
| 批次 4 验收「查询」 | 满足 | 状态过滤＋查询/重置 |
| 批次 4 验收「查看详情」 | **无详情弹窗**（设计性偏离：期间仅 3 个字段，行内已完整呈现） | 页面无 detail 入口 |
| 批次 4 验收「模拟新增/编辑」 | **无新增/编辑**（设计性偏离：期间由年结一键生成，属期末处理域未上线） | 页面 Alert `:91`、periodApi 头注 `:7-13`、D3 交付报告 §3 P-03 行 |
| 批次 4 验收「会计期间状态可展示」 | 满足 | 三态标签＋过滤 |
| D2 排期「P-03 会计期间（状态展示）」 | 满足且超出（实现了启用切换与账套同步） | §5-5~8 |
| D1 v2「Mock 接入目标＝mock/settings 域」 | 以手写服务层实现（前缀内 settings 域），未走契约生成链路 | §4.3、§7-P2-b |

**结论**：P-03 主体满足当前一期演示范围；两处「无详情/无新增编辑」为已载明的域边界口径（年结生成期间、结账/反结账归期末处理域 P-18），不属缺陷。实现范围超出 D2 对 P-03 的「状态展示」最低口径，超出部分（启用切换＋唯一性约束＋账套同步）正是 PR #17 独立审查修复 F-01 的成果，有单测保障。

## 7. 发现的问题及优先级

> 每条注明分类（已验证/推测/待验证）。按任务书 §9，本调查不实施任何修复，全部仅登记。

### P1｜凭证域与期间状态零联动（跨域一致性缺口）——已验证

凭证域完全不消费期间状态与「当前启用期间」：

- 新增/编辑凭证不校验期间是否存在或是否已启用：`services/voucherApi.ts:104、119` 均为 `period: input.period || DEFAULT_PERIOD`，无期间状态校验——可对已结账（CLOSED）或未启用（NOT_STARTED）期间记账。
- 凭证表单会计期间默认值用常量 `DEFAULT_PERIOD`（`'2026-12'`）而非 `currentEnabledPeriod()`：`Vouchers/VoucherFormModal.tsx:76`（新增初始值）；凭证列表期间过滤初始值同：`Vouchers/index.tsx:232`。
- 后果（推测，基于代码行为推断）：用户在 P-03 启用 2027-01 后，新增凭证仍默认 2026-12（此时已非启用期间），且可任选任意月份入账；工作台「借贷发生额」却按新启用期间统计（`Workbench/index.tsx:135-141`）——同屏两套期间口径，演示口径下自洽性受损。
- 影响：不影响 P-03 页面自身功能，但直接削弱 P-03「唯一启用期间＋账套同步」不变量的下游意义（账套-期间同步的设计意图即让下游消费统一口径）。
- 建议方向：凭证域属 P-11 页面域——表单/列表默认期间改用 `currentEnabledPeriod()`；服务层新增/编辑凭证时校验期间存在且状态为 ENABLED（或按演示口径放宽为「非 CLOSED＋警示标注」）。属跨域小批，不宜夹带在 P-03 范围内。

### P2-a｜期间页面启用成功判定违反项目统一约定——已验证

`Settings/Periods/index.tsx:50` 用 `if (res.code === 200)` 判成功，而 `services/mockApi.ts:24` 明文约定「页面成功分支一律用 isBizSuccess，禁散写 `code === 200`」。同页 `loadRows`（:30）已用 `isBizSuccess`——PR #17 审查修复轮对页面批量替换时漏改此一处。当前成功集为 {200,201,0}，期间 API 只会返回 200/500，行为等价、无实际缺陷；属约定一致性欠账。修复成本一行。

### P2-b｜settings 域无契约端点（计划内偏差，非新缺陷）——已验证

`contract/finance-openapi.json` 仅凭证域 7 条路径，期间无任何契约端点；periodApi 为手写服务。D2 排期 v1.2 批次 4 原计划含「settings 域契约＋处理器」，D3 交付报告 §2 已如实登记「代码沿用现有手写服务层＋localStorage 架构、四层迁移留待批次 1～2」。此项登记为需求覆盖差异，不作为新缺陷；跟进点＝四层架构迁移批次应把期间域端点（至少 列表/启用）纳入契约。

### P3-a｜存储基座不校验数据形状——已验证（代码）＋影响推断

`services/storage.ts:33-45` 只兜底「键缺失」与「JSON 解析失败」；JSON 合法但形状错误（如手工改动 localStorage、备份文件内容与键不匹配——导入仅按 `finMock.*` 前缀白名单放行，:96-100，不校验键内形状）时直接透传。对 P-03 的推断影响：期间列表可能渲染脏数据；`currentEnabledPeriod()` 在 book.enabledPeriod 无命中时静默回退到任一 ENABLED 或 `DEFAULT_PERIOD`（periodApi:50-58），不报错不提示。`storage.ts` 文件头已登记「整键覆盖无合并、多页签后写者胜」为演示接受限制，但「形状不校验」未在登记范围。演示场景影响低。

### P3-b｜备份导出对缺失键写入 null 键——已验证

`services/storage.ts:71-77` `finMockExport` 对每个受管键调 `finMockLoad(key, () => null)`——缺失键会以 `null` 值写入 localStorage（副作用）并出现在导出快照中。语义无害（导入侧会整包覆盖回），属实现瑕疵。

## 8. 业务规则与边界分析

### 8.1 期间状态机（已验证）

```text
NOT_STARTED ──启用（本页）──► ENABLED ──结账（期末处理域 P-18，未上线）──► CLOSED
ENABLED ──被新期间启用替代──► NOT_STARTED（自动，F-01）
CLOSED：无出边（反结账属 P-18；本域不可再启用——periodApi:74-75 拒绝）
```

CLOSED 状态当前仅由种子产生（2026-10、2026-11），与「结账未上线」自洽。

### 8.2 核心不变量（已验证，PR #17 审查修复 F-01 引入）

1. **唯一启用**：全程至多一个 ENABLED 期间——`applyEnabledPeriod` 将其余 ENABLED 期间复位为 NOT_STARTED（periodApi:34-42）。
2. **账套-期间一致**：`book.enabledPeriod` 与唯一 ENABLED 期间同步——periodApi 与 bookApi 共用同一核心函数（periodApi:29-33 注释、bookApi:35），避免双写不一致。
3. **回退链**：`currentEnabledPeriod()`＝账套启用期间（须命中期内 ENABLED 记录）→ 任一 ENABLED → `DEFAULT_PERIOD`（periodApi:50-58），异常态不抛错。

### 8.3 边界与异常路径核对表

| 边界 | 行为 | 证据 | 评价 |
|---|---|---|---|
| 启用不存在的期间 | 500「期间不存在或已被重置」 | periodApi:70-72；test:52 | 正确 |
| 重复启用已启用期间 | 500「只有未启用的期间才能启用」 | periodApi:74-76；test:48 | 正确 |
| 启用已结账期间 | 500 同上 | test:50 | 正确（反结账前不可逆） |
| 账套设已结账期间 | 500「已结账期间不能设为启用期间」 | bookApi:32-34；test:91 | 正确 |
| 账套设不存在期间 | 500「启用期间不存在，请先在会计期间中生成」 | bookApi:29-31；test:92 | 正确 |
| 排序稳定性 | `id`＝`YYYY-MM` 定长格式，字典序＝时间序，倒序渲染正确 | types.ts:92 注释、periodApi:62 | 正确 |
| 存储损坏（JSON 非法） | 回种子 | storage.ts:41-45 | 正确（演示口径） |
| 存储形状错误（JSON 合法） | 透传（见 §7-P3-a） | storage.ts:37-40 | 演示可接受，未登记 |
| 多页签并发 | 后写者胜（文件头已登记接受） | storage.ts:3-5 | 演示可接受 |
| 备份导入键注入 | 仅接受 `finMock.*` 前缀键 | storage.ts:96-100 | 正确 |
| 启用切换对既有凭证的影响 | 无影响（演示口径：期间停用不影响已存在凭证） | periodApi:12 注释 | 口径已在代码与页面明示 |
| 期间与凭证日期/期间字段的联动校验 | 无（见 §7-P1） | voucherApi.ts:104/119 | **缺口** |

### 8.4 分页与异常处理口径

列表 `pagination={false}`（页面 :144）——种子仅 6 条且期间数量天然有限（每年 12 条），演示口径下不分页合理；D2 排期对 P-03 仅要求「状态展示」，未列分页验收。页面加载失败分支（:36-38）在当前实现下不可达（listPeriods 无失败路径），属防御性代码，无害。

## 9. 测试覆盖情况

### 9.1 既有用例（`__tests__/settingsApi.test.ts`）

P-03 直接用例（describe「会计期间（P-03）」:33-77）：

| 行 | 用例 | 覆盖点 |
|---|---|---|
| 34 | 种子期间：两个月已结账、当月已启用、下年一季度未启用 | 种子完整性＋倒序＋currentEnabledPeriod 初值 |
| 44 | 仅未启用期间可启用；已启用/已结账返回业务失败 | 启用规则四分支（成功/重复/结账/不存在） |
| 56 | F-01：启用新期间自动停用原期间，全程仅一个 ENABLED，账套启用期间跟随 | 唯一性不变量＋账套同步 |
| 68 | F-01：连续切换期间保持单 ENABLED 不变量 | 不变量在连续操作下保持 |

关联用例：账套 describe :81-111（含 F-01 账套侧切换 ：102）；跨服务联动 ：299-304（enablePeriod 与 updateBook 组合回读）。

### 9.2 实测运行（本调查执行，基线 b438d6d）

```text
$ pnpm exec jest src/pages/FinanceMock/__tests__/settingsApi.test.ts
Test Suites: 1 passed, 1 total
Tests:       21 passed, 21 total
Time:        8.128 s
```

### 9.3 覆盖缺口（推测优先级，供审查参考）

1. `currentEnabledPeriod()` 的两条回退分支（账套指向非 ENABLED 期间、全表无 ENABLED）无直接单测——当前依赖不变量保证入口态健康，回退链属防御逻辑。
2. 页面组件层（过滤交互、启用确认弹窗、禁用态操作列）无组件测试——项目现状为服务层单测为主，非 P-03 独有缺口。
3. 凭证域与期间联动的负向用例为零（对应 §7-P1：行为本身缺失，测试自然缺位）。

## 10. 改进建议及实施优先级

> 均为建议登记，本调查不实施（任务书 §9）。

| 优先级 | 建议 | 涉及 | 理由 |
|---|---|---|---|
| 1 | 凭证域期间一致性：表单/列表默认期间改 `currentEnabledPeriod()`；服务层校验期间状态（存在且 ENABLED，或演示口径放宽为「非 CLOSED＋警示」） | VoucherFormModal/Vouchers/voucherApi | 唯一实质缺口（§7-P1）；建议独立小批，属凭证域 |
| 2 | `Settings/Periods/index.tsx:50` 改用 `isBizSuccess` | 1 行 | 统一约定欠账（§7-P2-a），可随任意相邻批次夹带 |
| 3 | 四层架构迁移批次将期间域端点（列表/启用）纳入契约 | contract/生成链路 | 补计划内缺口（§7-P2-b），随既定批次走 |
| 4 | `finMockLoad` 增加最小形状校验（可选）；`finMockExport` 消除 null 键副作用（可选） | storage.ts | 健壮性锦上添花（§7-P3），演示口径下可不做 |

**替代调查需求建议**（按任务书 §4.2：P-03 主体已满足当前范围，提出尚未完成的替代点）：「凭证录入域与会计期间状态的一致性」——即 §7-P1 的深化：梳理全部期间状态消费点（表单默认值、列表过滤、服务层校验、工作台统计），定义演示口径下的校验规则与提示文案，并补齐服务层负向用例。该需求边界清晰、有实测价值、且与 P-03 已建成的不变量直接衔接。

## 11. 已验证、推测、待验证事项

| 分类 | 事项 |
|---|---|
| 已验证 | §5 全部功能清单（12 项，代码＋单测证据）；§8 状态机/不变量/边界表；§7 各问题的代码事实（行号证据）；契约仅凭证域 7 路径；settingsApi 21/21 实测通过；种子数据形态（6 期间/账套 enabledPeriod＝2026-12） |
| 推测 | §7-P1 的后果描述（同屏两套期间口径损害自洽性——由代码行为推断，未做浏览器复现）；§9.3 覆盖缺口的优先级判断；`DEFAULT_PERIOD` 与 `currentEnabledPeriod()` 取值不一致在实际演示动线中的出现频率 |
| 待验证 | §1 模型版本快照、实际上游供应商与计费主体（宿主不暴露）；页面在真实浏览器中的渲染与交互（本阶段不做页面实测）；`DEFAULT_PERIOD` 常量在种子版本升级（如跨年）时的维护策略（代码未见自动机制，标注待验证） |

## 12. Token、费用和运行效率记录

| 项 | 记录 |
|---|---|
| 会话创建时间 | 未获取（宿主未暴露精确时刻） |
| 调查实际开始时间 | 未精确打点——估计 2026-12-30 16:10 前后（依据：会话启动即开始调查，至 16:19:04 时间戳完成调研阶段全部 26 次工具调用；估计值，非实测） |
| 调查结束时间 | 2026-12-30 16:19:04（调研结论汇报时刻，取自调查中执行的 `date` 输出） |
| 报告落盘时间 | 2026-12-30 16:20 前后（估计） |
| 输入 Token | 未获取（宿主不向会话暴露计量数据） |
| 输出 Token | 未获取 |
| 缓存 Token | 未获取 |
| 实际费用 | 未获取 |
| 估算费用 | 不提供——无 token 基数无法可靠估算，不冒充实际账单 |
| 工具调用次数 | 调研阶段（防撞→调研结论汇报）手动逐条计数 26 次（Bash 23、文件读取 3；另有 2 次进度清单登记不计入调查动作）；执行段（worktree 初始化、证据复核、报告落盘）另计，截至本报告写入累计 29 次。手动计数为逐响应块清点，可能有 ±1 误差 |
| 限流情况 | 未观察到 |
| 重试次数 | 0（无工具调用失败重试） |
| 排队时间 | 未获取 |
| 超时情况 | 未发生 |
| 人工干预次数及原因 | 1 次＝用户确认调研推荐并授权执行（流程决策，非纠错）；另有 1 次规程内提醒（会话实际模型与调研默认模型档位不同——即任务书指定的 M2 模型本身，按规程向用户提醒一句后继续） |

## 13. 关键原始证据

> 以下证据均在专属 worktree 内按行号复核（`git rev-parse HEAD`＝b438d6d72d22d13c82825ca3a69ebf4499132e83）。路径均相对仓库根。

**13.1 唯一启用＋账套同步核心（`apps/web/src/pages/FinanceMock/services/periodApi.ts:34-47`）**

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

**13.2 启用规则（`periodApi.ts:67-79`，节选）**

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
  ...
```

**13.3 账套侧一致性切换（`services/bookApi.ts:27-36`，节选）**

```ts
  if (input.enabledPeriod && input.enabledPeriod !== original.enabledPeriod) {
    const period = loadPeriods().find((p) => p.id === input.enabledPeriod);
    if (!period) {
      return withDelayError('启用期间不存在，请先在会计期间中生成');
    }
    if (period.status === 'CLOSED') {
      return withDelayError('已结账期间不能设为启用期间');
    }
    applyEnabledPeriod(input.enabledPeriod);
  }
```

**13.4 P1 证据（凭证域不消费期间状态）**

- `services/voucherApi.ts:104`：`period: input.period || DEFAULT_PERIOD,`（createVoucher）
- `services/voucherApi.ts:119`：`period: input.period || DEFAULT_PERIOD,`（updateVoucher）
- `Vouchers/VoucherFormModal.tsx:76`：`period: dayjs(\`${DEFAULT_PERIOD}-01\`),`（新增表单初始期间）
- `Vouchers/index.tsx:232`：`<Form.Item name="period" label="期间" initialValue={dayjs(\`${DEFAULT_PERIOD}-01\`)}>`（列表过滤初始值）

**13.5 P2-a 证据（`Settings/Periods/index.tsx:50`）**

```ts
    const res = await enablePeriod(row.id);
    if (res.code === 200) {
```

对照约定 `services/mockApi.ts:24-25`：

```ts
/** 业务成功判定（D2-01 统一成功集 {200, 201, 0}）：页面成功分支一律用它，禁散写 code === 200 */
export function isBizSuccess<T>(res: ApiRes<T>): boolean {
```

**13.6 类型与常量（`services/types.ts:89-97`、`constants/index.ts:19、60-64`）**

```ts
export type MockPeriodStatus = 'NOT_STARTED' | 'ENABLED' | 'CLOSED';
export interface MockPeriod {
  id: string;          // id＝YYYY-MM，与 yearMonth 同值
  yearMonth: string;
  status: MockPeriodStatus;
}
```
`DEFAULT_PERIOD = '2026-12'`；标签映射 NOT_STARTED＝未启用／ENABLED＝已启用／CLOSED＝已结账。

**13.7 种子期间（`constants/seedSettings.ts:35-42`）**

```ts
  periods: [
    { id: '2026-10', yearMonth: '2026-10', status: 'CLOSED' },
    { id: '2026-11', yearMonth: '2026-11', status: 'CLOSED' },
    { id: '2026-12', yearMonth: '2026-12', status: 'ENABLED' },
    { id: '2027-01', yearMonth: '2027-01', status: 'NOT_STARTED' },
    { id: '2027-02', yearMonth: '2027-02', status: 'NOT_STARTED' },
    { id: '2027-03', yearMonth: '2027-03', status: 'NOT_STARTED' },
  ] as MockPeriod[],
```

**13.8 契约端点枚举（脚本解析 `contract/finance-openapi.json` 全部输出）**

```text
/api/finance/vouchers ['get', 'post']
/api/finance/vouchers/{id} ['get', 'put', 'delete']
/api/finance/vouchers/{id}/audit ['post']
/api/finance/vouchers/{id}/unaudit ['post']
/api/finance/vouchers/{id}/post ['post']
/api/finance/vouchers/{id}/reverse ['post']
```
（期间域端点：0 条）

**13.9 单测实测输出（基线 b438d6d，本调查执行）**

```text
Test Suites: 1 passed, 1 total
Tests:       21 passed, 21 total
Time:        8.128 s
Ran all test suites matching /src\/pages\/FinanceMock\/__tests__/settingsApi.test.ts/i
```

**13.10 worktree 初始化核验输出**

```text
$ git worktree add ../finemock-bench-m2-glm-flash -b feat/bench-m2-glm-flash b438d6d72d22d13c82825ca3a69ebf4499132e83
准备工作区（新分支 'feat/bench-m2-glm-flash'）
HEAD 现在位于 b438d6d Merge pull request #28 from CharlesTsang2019/feat/zcode-six-workspace-capability-audit
$ git -C ../finemock-bench-m2-glm-flash rev-parse HEAD
b438d6d72d22d13c82825ca3a69ebf4499132e83
$ git -C ../finemock-bench-m2-glm-flash status -sb
## feat/bench-m2-glm-flash
```

## 14. 最终调查结论

1. **P-03 会计期间管理在基线 b438d6d 上已实现且满足一期演示范围**：列表（倒序）＋三态标签＋状态过滤＋启用动作（仅未启用可启用、二次确认）齐备；「无详情/无新增/无编辑/无分页」均为已载明的域边界口径（期间由年结生成、结账/反结账归期末处理域），不属缺陷。
2. **核心不变量健壮且有测试保障**：唯一启用期间＋账套启用期间同步由单一核心函数保证（periodApi/bookApi 共用），连续切换不变量有单测锁定；本次实测 settingsApi 21/21 通过。
3. **唯一实质缺口在下游**：凭证域对期间状态零消费（默认期间用常量、服务层无期间校验），削弱「唯一启用期间」不变量的下游意义——建议作为独立凭证域小批跟进（P1）。
4. **两处 P2**（页面成功判定违反统一约定、settings 域契约端点缺口为计划内偏差）与两处 P3（存储形状校验、导出 null 键）均已登记，成本与影响见 §7/§10。
5. 按任务书 §9 独立性要求，本调查未实施任何修复、未读取其他模型的调查报告与 PR、未修改业务代码与测试代码；全部结论以上述已验证/推测/待验证分类标注，供统一独立审查复核。
