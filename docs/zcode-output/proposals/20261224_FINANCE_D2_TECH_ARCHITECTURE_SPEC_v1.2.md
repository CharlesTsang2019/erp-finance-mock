# D2 技术架构设计方案（候选 v1.2）

> 任务：D2 技术架构设计与开发实施计划｜仓库：CharlesTsang2019/erp-finance-mock
> 基线：`main @ e9f758050d629382f02f66dd717ae9c9e2a0d869`（2026-12-24，PR #11 合并后）；本文全部代码事实经只读实测核对，证据见交付报告。
> 版本：**v1.2（2026-12-24）候选稿**。状态 DRAFT（待 ChatGPT 第三轮定点独立复核与负责人批准；随现行归档流程批入 `proposals/` 并登记 SOURCE_INDEX）。
> 版本沿革：v1＝初版（2026-12-24，原件保留不覆盖）；v1.1＝按 ChatGPT 首轮独立审查意见 D2-01～D2-06 定点修订（原件保留不覆盖）；**v1.2＝按 ChatGPT 第二轮复核意见三点定点修订（D2-01 状态码约定统一、D2-05 F-4-03 红冲态生成规则、D2-02 排期 P0 分层澄清——后者落点在排期文档 §8.5）**，逐项闭环对照见《D2 修订差异报告 v1.2》；已通过的第二轮范围外内容（含 D2-03／D2-04／D2-06 修订）自 v1.1 原样继承、未再改动。
> 依据：《协同开发实施总方案 V1.0／V1.1》（下称「总方案」）§五／§十／§十一 D2；《标准业务流程与 Mock 原型实施方案 V1.0》（下称「流程方案」）§2.3／§4／§7／§8；O-01《页面清单与需求映射表》v2（DOC-018）；《需求设计方案 v1.0 定稿》公开归档版（下称「需求 v1」）；B2 工作包 A-2／A-3／A-5 结论（经 DOC-018 复用引用）；ChatGPT 对 D2 v1／v1.1 的两轮独立审查意见（D2-01～D2-06，2026-12-24）。
> 写入口径：本文件是**设计候选稿**——所有工程与代码改造均为后续批次工作，本文不把任何设计写为已实施；涉及内部项目侧（正式后端、Swagger、真实数据）一律标注「内部侧·待核实」，不猜测。**交付边界（D2-06）**：本文件交付的是契约**设计规范**——契约文件 `contract/finance-openapi.json` 尚未创建，可执行契约与生成 Service 均属批次 1 交付物（§4.0）。

## 0. 速览

1. 目标架构＝**四层**：①页面层 → ②OpenAPI 契约＋生成 Service 层 → ③Mock HTTP 处理器层 → ④内存仓库＋种子＋纯函数层。落点沿用 B2 A-2 约定并逐文件定稿（§3）。
2. 契约＝共享前缀内单文件 `FinanceMock/contract/finance-openapi.json`（前缀内唯一事实源，随 Subtree 同步；两仓各自生成 Service）。**契约文件本体尚未创建，属批次 1 交付物（D2-06 边界，§4.0）**。信封 `Result{code,message,data}`、分页 `PageResult{list,total,pages,page,size}`、入参 `page`/`size`，与内部项目现行后端规范一致（总方案 §5.2／§5.4）。
3. **接口成功判定统一规范（D2-01，v1.2 状态码约定定稿）**：**Mock HTTP 响应统一 200**——成功与失败的全部差异体现在业务信封 code（创建成功 201／普通成功 200／兼容成功 0／业务失败 500）；HTTP 非 2xx 只出现在真实后端（401/403/500 等）或网络错误，由拦截器统一提示＋reject；拦截器为全仓唯一成功判定点；页面禁散写 `code === 200`（判不出 201 创建成功）；动作类（创建/修改/审核/过账/红冲/生成凭证）一律防重复提交并配测试要求（§5）。
4. 公开仓壳需补工程底座：启用 `request` 插件、`mock.include`、`openapi` 配置与脚本、简化版信封拦截器——现状全部缺失（§2.3、§12）。
5. 既有两页（凭证管理／财务工作台）经一个专用批次从手写 localStorage 层整体切到四层；前缀内 localStorage 读写全部退役，工作台「重灌种子／备份导出／导入」改为演示专用 mock 端点（§6.3、§9）。
6. V4（新建凭证「新增分录行」清空已填内容）安排为**前置批次 0**：组件级修复＋组件级测试＋影响面排查（编辑草稿共用同一组件路径，预期同受影响，修复批内实测定论）（§11）。
7. D1 四项排期缺口全部落位：P-06→批次 4、P-09→批次 4（备选批次 6）、P-30／P-34→批次 10 简化版、F-4-03→批次 8 并补演示验收（排期文档 §5）；**F-4-03 演示业务规则含红冲态四分支生成规则（v1.2 补齐），全部标注「演示假设/待确认」（D2-05，§6.4）**。原始 D3～D11 日计划保持历史基准不动。
8. **真实后端代理与 Mock 退场（D2-04）**：`MOCK=none` 或处理器删净而 proxy 未配置时，`/api` 请求由 dev server 兜底（404/失败），**不等于「真实后端已接管」**；退场顺序＝proxy 先行→`MOCK=none` curl 验证→按域删处理器逐域回归（§8.1，阶段二·内部侧实施，本任务只登记不实施）。
9. **启动脚本（D2-03）**：`start:finance-mock`＝`max dev`——mock 在 dev 下默认启用，`MOCK=true` 冗余，**不引入 cross-env**（§8、§12）；如批准「跨平台无 mock 启动（`MOCK=none`）」需求，另行登记 devDep `cross-env` 待授权。
10. 已知限制（写明并接受）：Umi mock 仅 dev server 生效，生产构建不带 mock——演示与页面验证一律走 dev 启动；dev server 重启或 mock 文件变动即回种子（§13）。

## 1. 设计目标与硬约束

- **G1 页面调用层切换不变**：页面只 import 生成 Service 并按信封消费；切真实后端时仅「生成物重生成＋mock 退场」，页面零改动（总方案 §5.3、§十迁移原则）。
- **G2 双仓一致**：公开仓与内部项目使用同一契约文件、同一生成器、同一信封／分页规范；请求体系差异以最小兼容收敛，不另造业务 API Adapter（总方案 §5.1／§5.4）。
- **G3 不新增运行时依赖**：新增仅限 devDependency（生成器、组件级测试库）；`antd`／`@ant-design/pro-components` 走 workspace catalog 且版本不动（6.6.5／3.1.15-2）。**v1.1 基线确认：两个 `package.json` 均未声明 `cross-env`（2026-12-24 实测）——按 §8 方案启动脚本不依赖它，不新增**（D2-03）。
- **G4 Mock 保真**：mock 模拟真实接口的分页、查询、校验、状态变化与错误响应，不用静态 JSON 页面展示（总方案 §5.5）；mock 路由 URL 与真实后端一致（`/api/finance/**`）。
- **G5 手工维护 mock**：不假定生成器自动 mock 能覆盖财务场景；层③为手工维护，与生成物目录严格分离（总方案 §5.6）。
- **G6 前缀纪律**：前缀 `apps/web/src/pages/FinanceMock/` 内全部共享、外全部不共享；前缀内不出现 `.sh/.bak/.gz/.log/.env*` 文件名；页面禁读写 localStorage（流程方案 §4.1、O-01 §5.2）。
- **G7 演示纪律**：页面标「演示数据，非正式财务账」；未确认规则标「演示假设／待确认」；mock 业务规则不得视为正式后端规则（流程方案 §4.4、总方案 §十）——F-4-03 演示业务规则（§6.4）全部适用本条。

## 2. 现状核查（基线 main@e9f7580 实测）

### 2.1 独立运行壳（前缀外）

| 项 | 实测现状 |
|---|---|
| 构建 | `@umijs/max` 4.6.82／antd 6.6.5（catalog）／pro-components 3.1.15-2（catalog）／react 18.3.1／TS 5.8.2／jest 29.7；Node ≥22（实测 22.23.1）、pnpm 10.32.1（packageManager 固定）；**`cross-env` 未在两个 `package.json` 声明（v1.1 复核）** |
| `config/config.ts`（19 行） | 仅 antd／initialState／model／mfsu／esbuildMinifier——**无 `request`、无 `mock`、无 `openapi`、无 `proxy` 配置** |
| `config/routes.ts` | `/user/login`、`/op4` redirect、`/op4/workbench`、`/op4/vouchers`、`/` redirect、`*`→404（与路由契约一致） |
| `src/app.tsx`（38 行） | mock 会话（localStorage `fm.demo.session`）＋antd `<App>` 容器＋ProLayout＋退出登录（actionsRender）＋onPageChange 登录守卫；**无 request 运行时配置块** |
| 请求与错误处理 | **无任何拦截器／requestErrorConfig**（全仓 grep `errorConfig|interceptor` 零命中）；无 `src/services/` 目录 |
| mock 与生成器 | **无 `mock/` 目录、无 @umijs/openapi 依赖、无 openapi 配置**（全仓 grep 零命中） |
| 契约文件（前缀外三件） | `src/utils/excelExport.ts`（＋单测 4 用例）、`src/components/ProDescriptions/index.tsx`、`src/styles/useDetailModalStyles.ts`——在位 |
| 质量闸基线 | `pnpm tsc` 0 错误；jest＝FinanceMock 34＋excelExport 4＝38 用例 |

### 2.2 共享前缀模块（17 文件／2014 行）

16 个既有文件（1999 行）与 O-01 §4.2 盘点逐字一致；其后仅新增 `components/DemoWatermark.tsx`（15 行）。要点：

- `services/voucherApi.ts`（213）：业务规则与 localStorage 交织；`:2` 从 React 组件文件导入 `SUBJECT_MAP`（Node 进程加载不了）；`:13` 绕过 storage 直读 localStorage；状态机 DRAFT→APPROVED→POSTED→REVERSED；红冲＝负向分录＋原号 `-R`。
- `services/storage.ts`（97）：`finMock.*` 键基座（缺失/损坏回种子、发号、重置、快照导出、导入校验 `:76-97` 纯规则）。
- `services/mockApi.ts`（22）：120ms 延迟＋信封外壳。
- `services/types.ts`（72）：域类型＋`ApiRes<T>{code,message,data}`（已具后端 Result 形状）。
- 页面消费范式：`res.code === 200 ? res.data : message.error(res.message)`；列表页为「查询 Card＋ProTable（dataSource 本地态＋前端分页）」。**该范式只认 200：创建类成功 code=201 会被误判为失败并弹错——正是 D2-01 要求统一成功判定的动因，批次 2 页面切换时一并消除（§5.1/§5.2）**。
- `__tests__/`：seedBalance 6＋storage 13＋voucherApi 15＝34 用例，全部纯逻辑层（jsdom＋global.localStorage mock），**覆盖不到组件交互类缺陷**。

### 2.3 D2 落地物缺口（实测确认，较 O-01 §4.4 复核新增一项）

`contract/finance-openapi.json`、`FinanceMock/mock/` 处理器、`FinanceAPI` 命名空间、`src/services/finance/` 生成物、`config.ts` 的 `mock.include`、`openapi` 脚本、`start:finance-mock` 脚本、统一 code 判定拦截器（简化版）——全部不存在；**另确认 `request` 插件未启用**（生成 Service 依赖的 `request` 方法当前在公开壳不可用），同样属缺口。**以上缺口在 D2 交付时点维持存在（D2-06）：D2 交付的是设计规范，缺口消除断点在批次 0～2。**

### 2.4 V4 缺陷证据

README「已知问题」已登记；B1 页面验证报告（DOC-006）证据行原文：「❌点『新增分录行』把既有行已填内容（摘要/科目/金额）全部洗空，2 次复现→平衡凭证需≥2 行，新建流程实际不可用；⚠初始第 1 行 read 态死行（无输入控件无删钮）；⚠弹窗取消后重开：行键残留、内容清空（脏行堆积）」。**维持未修复定性，修复方案见 §11。**

## 3. 四层目标架构

### 3.1 总览与调用关系

```text
页面层（层①，前缀内 FinanceMock/<业务域>/）
      │  import 生成 Service：@/services/finance/*（白名单扩展项，见 §12/TD-11）
      │  import 前缀内组件／常量／类型（相对路径；类型可用 FinanceAPI.* 全局命名空间）
      ▼
生成 Service（层②，前缀外 src/services/finance/，两仓各自 pnpm openapi 生成）
      │  umi request → /api/finance/**（HTTP）
      ▼
Mock 处理器（层③，前缀内 FinanceMock/mock/，dev server Node 进程加载）
      │  解析参数 → 调层数据层 → 组装信封（HTTP 200 + Result）
      │  仅相对路径 import；禁 @/ 别名、禁 React/antd、无 localStorage（平台约束）
      ▼
内存仓库＋种子＋纯函数（层④，前缀内 FinanceMock/mock-data/）
      │  内存集合＋发号＋重置/快照；各业务域规则纯函数；种子数据
```

- 真实后端阶段：层③按「后端每完成一个域端点删对应处理器」逐步退役；**未命中 mock 的 `/api` 请求落代理（`config.proxy`）——注意：当前公开仓 `config.ts` 无 proxy（§2.1 实测），`MOCK=none` 或处理器删净而 proxy 未配置时，`/api` 请求由 dev server 兜底（404/请求失败），并不等于「真实后端已接管」；代理配置落点、两环境区分与退场顺序规范见 §8.1（阶段二·内部侧实施，本方案只登记）**。层①页面代码与层②调用方式**零改动**（层②按正式 Swagger 重生成，契约差异按总方案 §5.3 显式处理，不直接覆盖）。
- 层②生成物**不入前缀、不参与同步、禁手改**（生成文件头自带 `// @ts-ignore`＋`/* eslint-disable */`）；类型经 `declare namespace FinanceAPI` 全局环境命名空间供前缀内直接引用。

### 3.2 目录结构（目标态）

```text
apps/web/src/pages/FinanceMock/            # 共享前缀（目录内全部随 Subtree 双向同步）
├─ contract/
│  └─ finance-openapi.json                 # 唯一契约事实源（单文件；随前缀同步）——尚未创建，批次 1 交付（D2-06）
├─ mock/                                   # 层③ 处理器（仅 dev server 生效；仅相对导入；按业务域一文件）
│  ├─ voucher.ts                           # 凭证域（批次 2）
│  ├─ demo.ts                              # 演示专用端点：重置／导出／导入（批次 2）
│  └─ settings.ts｜initial-balance.ts｜ledger.ts｜ar-ap.ts｜fixed-asset.ts｜closing.ts｜
│     report.ts｜workbench.ts｜import-center.ts   # 随对应批次新增
├─ mock-data/                              # 层④ 数据层（纯 TS；禁 React/antd/localStorage）
│  ├─ db.ts                                # 内存仓库基座：集合／发号／重置／快照（批次 2）
│  ├─ seeds/                               # 种子（自 constants/seed*.ts 迁入，数据一字不改）
│  ├─ shared/                              # 信封 helper、分页 helper、科目字典（SUBJECT_MAP 迁入）、通用纯函数
│  ├─ types.ts                             # 域类型（自 services/types.ts 迁入；仅供层③/④与测试）
│  ├─ voucher/                             # 凭证域规则纯函数＋仓库（自 services/voucherApi.ts 重构迁入）
│  └─ <其余域同型>/                         # 随批次新增
├─ constants/                              # 页面侧 UI 常量（状态标签/颜色/默认期间；保留）
├─ components/                             # DemoWatermark、MockSubjectSelect（SUBJECT_MAP 迁出后仅组件）
├─ Workbench/  Vouchers/                   # 既有页面（层①）
├─ Settings/｜InitialBalance/｜Ledgers/｜Closing/｜ArAp/｜FixedAssets/｜Reports/｜ImportCenter/
│                                          # 新页面目录（层①，每页一子目录，随批次新增）
└─ __tests__/                              # 层④单测＋契约 sanity＋组件级测试（批次 0 起）

apps/web/src/services/finance/             # 层② 生成物（前缀外；两仓各自生成；禁手改；不入前缀）
├─ typings.d.ts                            # declare namespace FinanceAPI{…}
└─ <tag>.ts                                # 按契约 tag 拆分（生成器行为以 1.14.1 实测为准）
```

前缀内新增目录均为共享内容；`mock/` 与 `mock-data/` 文件名不触 `.gitignore` 排除形态（无 `.sh/.bak/.gz/.log/.env*`）。

### 3.3 现有文件迁移映射（批次 2 执行，此处为设计定稿）

| 现文件 | 去处 | 说明 |
|---|---|---|
| `services/voucherApi.ts` 业务规则 | `mock-data/voucher/`（纯函数＋仓库） | `isBalanced`、状态机流转、发号防重号、红冲生成规则保留为纯函数；localStorage 读写剥离 |
| `services/voucherApi.ts` 信封＋延迟 | 信封改由 `mock/voucher.ts` 组装；`mockApi.ts` 退役 | HTTP 天然异步，`withDelay` 人工延迟不再需要 |
| `services/storage.ts` 读写基座 | `mock-data/db.ts`（内存仓库） | 「缺失/损坏回种子」语义由种子装载替代 |
| `services/storage.ts` 重置／导出／导入 | `mock-data/demo.ts`＋`mock/demo.ts` | 导入校验纯规则（JSON／对象／种子版本标记／仅前缀键）原样保留 |
| `services/mockApi.ts` | 退役 | — |
| `services/types.ts` | `mock-data/types.ts` | `ApiRes` 信封类型由生成层 `Result` 取代；域类型留层④ |
| `constants/seedSubjects.ts`、`seedVouchers.ts` | `mock-data/seeds/` | 数据一字不改；`seedBalance.test.ts` 仅改导入路径 |
| `components/MockSubjectSelect.tsx` 的 `SUBJECT_MAP`/`subjectLabel` | `mock-data/shared/` | 修复「层③加载不了组件文件」的已知分层瑕疵；组件与页面改从 shared 导入 |
| `constants/index.ts` | 保留（UI 常量） | `FIN_MOCK_NS`/`FIN_MOCK_SEED_VERSION` 迁 `db.ts`；`roundAmount` 迁 shared，UI 侧可 re-export 过渡 |
| `__tests__/voucherApi.test.ts` | 层④凭证仓库测试 | `localStorage.clear()`→`db.reset()`；用例语义不变 |
| `__tests__/storage.test.ts` | demo 快照校验测试 | 校验纯逻辑随迁保留 |
| `__tests__/seedBalance.test.ts` | 不动（仅改导入路径） | 种子数据不变 |

### 3.4 层间职责与禁止事项

| 层 | 职责 | 禁止 |
|---|---|---|
| ① 页面 | 交互编排、UI 状态、调生成 Service；动作类防重复提交（§5.3） | 读写 localStorage；import 手写数据层；绕过信封直接消费 data；**散写 `code === 200` 成功判定（§5.1）** |
| ② 生成 Service | 纯 HTTP＋类型（`FinanceAPI` 命名空间） | 手改生成文件；写业务规则 |
| ③ mock 处理器 | 解析请求→调层④→组装信封——**HTTP 恒 200（v1.2 定稿），成功/失败只由信封 code 区分（创建成功 201／普通成功 200／业务失败 500，§4-5）** | import React/antd 组件；用 `@/` 别名；碰 localStorage；写业务规则（规则在层④）；**返回任何非 200 的 HTTP 状态码** |
| ④ 仓库＋纯函数 | 业务规则、内存集合、种子、发号、重置/快照 | 依赖浏览器对象（window/document/localStorage）；依赖 React/antd |

## 4. 接口契约约定（contract/finance-openapi.json）

> **4.0 交付边界（D2-06）**：本节是接口契约的**设计规范**（信封／分页／命名写法约定＋端点初稿）。契约文件 `contract/finance-openapi.json` **尚未实际创建**（§2.3 缺口实测）；可执行契约文件＋`pnpm openapi` 生成 Service 均属**批次 1 交付物**（排期文档批次 1）。本文全部「契约」表述均指设计规范，不得解读为契约文件已存在。

1. **权威源**：原型阶段＝本契约文件（前缀内，随同步；批次 1 创建）；正式阶段＝内部项目后端 Swagger/OpenAPI（内部侧·待核实），差异显式检查处理（总方案 §5.3）。
2. **路径前缀**：全部 `/api/finance/**`（B2 已核与现有接口不冲突；内部侧最终以真实后端为准）。
3. **tag＝业务域**：`voucher`／`settings`／`initial-balance`／`ledger`／`ar-ap`／`fixed-asset`／`closing`／`report`／`workbench`／`import-center`／`demo`；生成文件按 tag 拆分。
4. **operationId**：稳定、唯一、camelCase 动词开头（`listXxx`／`getXxx`／`createXxx`／`updateXxx`／`deleteXxx`／业务动作动词，如 `auditVoucher`）；改名视为破坏性变更，须换契约评审。
5. **信封与两级状态语义（D2-01，v1.2 状态码约定定稿）**：所有响应 Schema 包 `Result<T>`＝`{ code: number, message: string, data: T }`。两级语义分立，不得混用：
   - **Mock HTTP 响应统一 200**：mock 处理器的全部业务响应（成功与业务失败）HTTP 状态码一律 200，**不存在 Mock HTTP 201**；成功与失败只由业务信封 code 区分。
   - **业务信封 code＝业务层语义，成功集＝{200, 201, 0}**：201＝创建成功（POST 创建业务实体的端点）；200＝普通成功（查询/修改/删除/审核/过账/红冲等业务动作与 demo 管理端点）；0＝兼容内部现行后端的历史成功形态（总方案 §5.4；内部侧错误码表最终以真实后端为准）。业务失败＝HTTP 200＋`code:500`＋中文 message。
   - **真实后端 HTTP 非 2xx 仍由拦截器处理**：401/403/500 等非 2xx 只可能来自真实后端或网络错误，由拦截器统一提示＋reject，页面只走 catch 分支——Mock 环境下页面永远不会遇到非 2xx 业务响应。
   - **两级语义不得混用**：禁止用 HTTP 状态码判断业务成败（Mock 恒 200 使其在 Mock 环境无信息量）；**禁止只判 `code === 200`**（会漏判 201/0，导致「创建成功被误报失败、用户重复提交」）。统一成功判定规范见 §5。
6. **分页**：列表响应 `data = PageResult<T> = { list, total, pages, page, size }`；入参 `page`（1 起）＋`size`＋域过滤参数；凭证列表过滤参数含 `sourceType`/`sourceId`（F-4-03 单据反查，§6.4）。
7. **枚举与字典**：业务状态用大写下划线字符串枚举（凭证：`DRAFT/APPROVED/POSTED/REVERSED`；其余逐批定义），统一收口 `components.schemas`；中文标签／颜色属页面层 UI 常量（`constants/`），不入契约。
8. **日期与金额**：日期 `YYYY-MM-DD`；期间 `YYYY-MM`；时间戳 `YYYY-MM-DD HH:mm:ss`（演示语义，与现状一致）。金额 number 两位小数；凭证分录借贷互斥（一侧为 0）。
9. **必填/非必填**：契约逐字段标注 `required`；未标注一律可空，处理器与页面不得假定必填。
10. **增量扩充规则**：契约按业务域随批次追加（每批把当域端点补进契约→`pnpm openapi` 重生成→冒烟）；已发布端点仅可向后兼容追加字段，破坏性变更换契约评审记录。
11. **生成配置**（批次 1）：`config.ts` 增 `openapi.finance` 入口（from＝契约文件、to＝`src/services/finance`、namespace=`FinanceAPI`、requestLibPath=`@umijs/max`、mock=false）；`apps/web` 增 devDependency `@umijs/openapi`（^1.14.1）与脚本 `openapi`。入口写法与默认路径以生成器实测为准（批次 1 先冒烟验证再定稿契约文件名与配置块）。
12. **契约 sanity 单测**：operationId 唯一、路径前缀、信封／分页必备字段（纯 JSON 校验，随契约扩充滚动维护）。

**端点初稿**（供各批次细化；非最终定稿，各批实施前把当域端点定稿进契约；成功 code 均指业务信封 code，Mock HTTP 恒 200）：

| 域（tag） | 代表端点（方法 路径 — operationId） | 主要批次 |
|---|---|---|
| demo | POST `/api/finance/demo/reset` — resetDemoData；GET `/api/finance/demo/export` — exportDemoData；POST `/api/finance/demo/import` — importDemoData（均为演示管理动作，成功 code 200） | 2 |
| voucher | GET `/api/finance/vouchers` — listVouchers（PageResult；过滤参数含 `sourceType`/`sourceId` 反查，§6.4）；GET `/api/finance/vouchers/{id}` — getVoucher；POST `…/vouchers` — createVoucher（**信封 code 201**）；PUT `…/vouchers/{id}` — updateVoucher；DELETE `…/vouchers/{id}` — deleteVoucher；POST `…/vouchers/{id}/audit｜unaudit｜post｜reverse`（成功 code 200） | 2／6 |
| settings | subjects／periods／aux-dims／partner-mappings／payment-accounts／cash-flow-items／voucher-templates 各 CRUD（创建类信封 code 201，其余 200） | 4 |
| initial-balance | subject-balances／aux-balances／partner-balances／asset-balances ＋ trial-balance（试算）＋ init-check | 5 |
| ledger | general-ledger／detail-ledger／journal／balance-table／aux-detail 查询（PageResult） | 7 |
| ar-ap | bills（AR/AP）／receipts-payments／settlements／partner-balances ＋ POST `…/bills/{id}/generate-voucher`（F-4-03；**首次生成创建新凭证＝信封 code 201；幂等返回原凭证＝200；原凭证红冲后重做新凭证＝201**——四分支规则见 §6.4） | 8 |
| fixed-asset | categories／cards／depreciation-runs／depreciation-records／changes-disposals／asset-reports | 9 |
| closing | transfer-profit 预览／执行、closing-checks、close／unclose | 10 |
| report | balance-sheet／income-statement／cash-flow-statement ＋ report-templates（简化）／print-templates（简化） | 10 |
| workbench | GET `…/workbench/summary`（统计卡）、GET `…/workbench/todos`（待审核凭证／未生成凭证单据／期末提醒） | 11 |
| import-center | schemes／templates（模板与字段映射）／precheck／batches | 11 |

## 5. 错误处理与页面消费范式（D2-01 统一规范）

### 5.1 失败形态与简化拦截器（批次 1，公开仓壳）

- 公开仓新增 `src/requestErrorConfig.ts`（简化版）＋`src/app.tsx` 增 request 运行时配置块。**拦截器是全仓唯一的成功判定点**：信封 `code ∉ {200,201,0}` → 统一 message 提示＋reject；HTTP 非 2xx／网络错误 → 统一提示＋reject。同时导出防御谓词 **`isBizSuccess(res)`**（＝`code ∈ {200,201,0}`）供极端防御场景使用。以内部项目现行 `requestErrorConfig` 行为为蓝本裁剪（其完整版含登录态与业务错误类型，属内部侧实现；公开仓只保留信封判定语义，行为对齐）。
- **两条失败分支的环境归属（v1.2 定稿）**：Mock 环境业务响应 HTTP 恒 200（§4-5）——拦截器的**非 2xx 分支在 Mock 环境不触发**，只由真实后端（401/403/500 等）或网络错误触发；信封失败分支（code 500）在 Mock 与真实后端环境下行为一致（统一提示＋reject），保证页面走同一条失败代码路径。
- **页面禁止散写成功判定**：经拦截器 resolve 的响应必为成功信封（失败路径全部 reject），页面 try 分支不再判 code；如必须防御判定，只允许调用 `isBizSuccess`，禁止散写 `res.code === 200`。批次 2 起把「前缀内无 `code === 200` 散写」列为 grep 验收项。现行「`res.code === 200 ? … : message.error`」范式（§2.2）在批次 2 页面切换时一并消除——该范式判不出 201 创建成功，是「创建成功被误报失败→用户重复提交」的根源。
- 页面成功率路径不受影响；失败路径双仓表现一致（统一提示、调用方收到 reject）。
- **拦截器单测（批次 1 验收）**：code 200/201/0 放行；code 500 与其他未知值 reject＋提示；HTTP 401/500/网络错误 reject＋提示。

### 5.2 页面消费范式（设计示意，非实施代码；批次 2 起统一；覆盖列表与全部动作类）

```tsx
import { listVouchers, createVoucher, auditVoucher, postVoucher, reverseVoucher } from '@/services/finance/voucher';
// 类型直接用全局命名空间：FinanceAPI.Voucher / FinanceAPI.PageResult 等

// ① 列表查询：ProTable request 范式——resolve 即成功，不再判 code
<ProTable<FinanceAPI.Voucher>
  request={async (params) => {
    try {
      const res = await listVouchers({ page: params.current ?? 1, size: params.pageSize ?? 10 /* ＋过滤，含反查 sourceType/sourceId（§6.4） */ });
      return { data: res.data.list, total: res.data.total, success: true };
    } catch {
      return { data: [], total: 0, success: false }; // 失败已由拦截器统一提示
    }
  }}
/>

// ② 动作类（创建/修改/审核/过账/红冲）：try/catch＋防重复提交（§5.3）
const [submitting, setSubmitting] = useState(false);
const run = async (input: FinanceAPI.VoucherInput) => {
  if (submitting) return false;      // 防重复提交：请求在途直接忽略后续触发
  setSubmitting(true);
  try {
    await createVoucher(input);      // 创建成功＝信封 code 201（HTTP 恒 200）由拦截器放行——resolve 即成功
    message.success('保存成功');
    return true;                     // 成功交互（关弹窗/刷新列表）
  } catch {
    return false;                    // 拦截器已提示；保存失败保持弹窗
  } finally {
    setSubmitting(false);
  }
};
// 提交按钮以 submitting 驱动 loading/禁用：连续快速点击只会发出一次请求
```

**六类操作的成功 code 与防重复要求**（下表成功 code 均为**业务信封 code**；Mock HTTP 恒 200，§4-5）：

| 操作类 | 代表端点 | 成功 code | 防重复提交 |
|---|---|---|---|
| 列表查询 | listVouchers | 200 | 无副作用，不作要求 |
| 创建 | createVoucher | **201**（旧范式误判点） | 在途禁用＋组件用例（双击仅一次请求，批次 2） |
| 修改 | updateVoucher | 200 | 在途禁用 |
| 审核/弃审 | auditVoucher／unauditVoucher | 200 | 在途禁用＋层④状态机防护（非目标状态→业务失败 code 500）（批次 6） |
| 过账 | postVoucher | 200 | 同上（已过账再点→业务失败）（批次 2/6） |
| 红冲 | reverseVoucher | 200 | 在途禁用＋层④防重（原凭证已红冲→业务失败 code 500）（批次 2/7） |
| 单据生成凭证（F-4-03） | generate-voucher | **首次生成 201／幂等返回原凭证 200／红冲后重做新凭证 201** | 在途禁用＋层④四分支幂等（§6.4）（批次 8） |

- mock 层③对业务失败统一返回 HTTP 200＋code 500 信封，保证页面在 mock 与真实后端两种环境下走同一条失败代码路径。
- **mock 幂等口径（演示假设）**：除 F-4-03（§6.4 四分支幂等）外，mock 层不做请求幂等——与真实后端一致的假设；重复提交防线以前端在途禁用＋层④状态机防护为主，测试要求见 §5.3。

### 5.3 防重复提交规范与测试要求（D2-01）

**规范**：①全部动作类提交按钮在请求在途期间禁用（loading/confirmLoading/在途状态驱动）；②表单提交入口先查在途标志、在途即短路；③列表行操作按钮在响应返回前禁用；④mock 层不做通用幂等（除 §6.4 F-4-03 四分支幂等），重复提交防线以前端＋层④状态机防护为主。

**测试要求（按批次落位）**：
- 批次 1：拦截器单测（§5.1——200/201/0 放行，其余 reject）。
- 批次 2：组件级用例——新建凭证「保存」双击仅发一次请求；创建成功（信封 code 201）页面走成功分支不弹错；审核/过账/红冲按钮双击防护。
- 批次 6：弃审（unaudit）双击防护用例随域补齐。
- 批次 7：红冲防重单测——原凭证已红冲再点→业务失败 code 500＋统一提示。
- 批次 8：F-4-03 层④单测六项（四分支生成规则＋唯一性拦截＋反查区分，§6.4）＋生成按钮双击用例。

## 6. 数据模型与 Mock 数据字典

### 6.1 实体总表（关键字段为示意粒度，字段定稿随各批契约）

| 实体 | 关键字段 | 关联 | 引入批次 |
|---|---|---|---|
| 账套 Book | id、code、name、standard、enabledPeriod、negativeReclassSwitch（演示假设参数） | 期间、科目 | 4 |
| 会计期间 Period | id（＝`YYYY-MM`）、yearMonth、status（未启用/已启用/已结账） | 凭证、结账 | 4 |
| 会计科目 Subject | id＝code、code、name、level、parentCode、direction（借贷方向） | 分录、余额、报表 | 已有（seedSubjects 21 个，数据沿用） |
| 辅助档案 AuxDim | id、dimension（客户/供应商/部门/项目）、code、name | 分录辅助核算 | 4 |
| 往来单位对照 PartnerMapping | id、partnerCode、partnerName、dimItemId、enabled | 辅助档案、往来单据 | 4（缺口页 P-06） |
| 付款方式与账户 PayAccount | id、type、name、accountNo（演示脱敏）、currency | 收付款单 | 4 |
| 现金流量项目 CashFlowItem | id、code、name、category（经营/投资/筹资） | 凭证辅助、现金流量表 | 4 |
| 凭证模板 VoucherTemplate | id、code、name、entries[]（模板分录：科目＋方向＋金额来源说明）、applicableTypes[]（适用单据类型，§6.4） | 凭证生成（F-4-03）、快速录入 | 4（P-09；备选批次 6） |
| 凭证 Voucher | 现有字段＋sourceType/sourceId（来源单据）＋reversedFromVoucherId（红冲关联原凭证，v1.2 新增设计，批次 8 落地）＋createdBy/auditedBy（制审分离演示） | 分录、来源单据、折旧 | 已有（字段扩充批次 6／8） |
| 凭证分录 Entry | id、subjectCode、subjectName、summary、debit、credit、auxiliaries[{dimension,itemId}] | 科目、辅助档案 | 已有（auxiliaries 批次 6） |
| 应收应付单 ArApBill | id、billNo、type（AR/AP）、partnerId、period、billDate、amount、settledAmount、unsettledAmount、status、sourceType/sourceId | 收付款、核销、凭证 | 8 |
| 收付款单 ReceiptPayment | id、billNo、type、partnerId、accountId、amount、status | 核销、凭证 | 8 |
| 核销明细 Settlement | id、sourceBillId、paymentId、amount、settleDate | 应收应付单、收付款单 | 8 |
| 固定资产类别 AssetCategory | id、code、name、depreciationMethod、lifeMonths、residualRate | 资产卡片 | 9 |
| 资产卡片 AssetCard | id、code、name、categoryId、originalValue、startDepreciatePeriod、accumulatedDepreciation、netValue、status | 折旧、处置 | 9 |
| 折旧记录 DepreciationRecord | id、assetId、period、amount、voucherId | 资产、凭证 | 9 |
| 导入方案 ImportScheme | id、name、targetType、fieldMappings[] | 导入批次 | 11 |
| 导入批次 ImportBatch | id、schemeId、fileName、status、successCount、errorCount、rows[] | 导入方案 | 11 |
| 期末检查 ClosingCheck | id、period、level（阻断/提醒）、result、description | 结账 | 10 |
| 报表模板 ReportTemplate（简化） | id、name、type、items[] | 报表展示 | 10（P-30 简化版） |
| 打印模板 PrintTemplate（简化） | id、name、type、content | 凭证打印 | 10（P-34 简化版） |

数据模型原则（沿用流程方案 §4.3）：实体以 ID 关联、不用显示名拼接；同一单据核销后列表/往来余额/往来明细/工作台待办同步变化；凭证过账后账簿与余额同步；折旧凭证与资产记录互相可追溯；结账后期间状态与操作权限提示同步；提供「恢复演示初始数据」。

### 6.2 种子与演示数据

- 种子沿用＋扩充：科目 21 个沿用；演示公司、期间（`2026-12`）、往来单位样例、账户、凭证模板、期初样例等随各批次补入 `mock-data/seeds/`，全部为虚构样例；未确认口径页面标「演示假设／待确认」。
- 种子版本标记 `seedVersion` 机制保留（结构演进触发整体重灌）。
- 原 D2 计划交付物《Mock 数据字典》以本节＋各批契约为载体；《标准演示流程图》以流程方案 §3 文字流程为准，本设计不另画。

### 6.3 演示数据管理（localStorage 能力 → demo 端点）

| 现能力（localStorage） | 目标（demo 端点，批次 2） | 语义变化 |
|---|---|---|
| 重灌种子 `finMockReset` | POST `/api/finance/demo/reset` | 清全部内存集合并回种子 |
| 备份导出 `finMockExport` | GET `/api/finance/demo/export` | 导出 dev 进程内全部内存集合快照（含种子版本标记） |
| 备份导入 `finMockImport` | POST `/api/finance/demo/import` | 保留现有校验规则（合法 JSON／对象／含种子版本标记／仅本模块前缀键）后整包替换 |

备份语义变化：快照属 dev 进程内存态，**跨 dev server 重启不保值**（§13）；价值在演示期间的现场恢复与场景切换。多页签共享同一 dev 进程内存仓库，较 localStorage「后写者胜」更一致。

### 6.4 F-4-03 单据生成凭证：演示业务规则（D2-05，v1.2 补齐红冲态；全部为演示假设／待确认）

> **口径声明**：本节规则仅为**演示业务规则（演示假设）**，用于支撑原型演示、测试与验收，**不是已确认的正式财务制度**；不得对外表述为正式规则。正式口径是否确认由需求方裁定，登记于决策文档 §3 待确认事项。

**生成状态四分支规则**（对同一来源单据 `sourceType + sourceId` 触发生成凭证时按当前状态判定）：

| 分支 | 单据/凭证当前状态 | 触发生成的行为 | 成功信封 code |
|---|---|---|---|
| ① | 来源单据尚未生成过凭证 | 按模板生成新凭证（独立新号） | **201**（创建成功） |
| ② | 已存在有效凭证（未红冲：DRAFT/APPROVED/POSTED） | **幂等返回原凭证**（message「该单据已生成凭证 <凭证号>」），不报失败、不生成第二张；页面定位并高亮原凭证 | 200 |
| ③ | 曾生成凭证且原凭证已红冲（REVERSED，红冲凭证 `-R` 在册），当前无有效凭证 | **允许再次生成新凭证（错账重做语义）**：按模板重新生成，新凭证独立新号，与原凭证经同一来源单据键＋反查建立追溯 | **201**（创建成功） |
| ④ | 红冲后已存在重做的有效凭证 | 同分支②——幂等返回当前有效凭证 | 200 |

判定顺序：先查「有效凭证」（未红冲）——在册则走分支②/④（幂等返回）；不在册则走分支①/③（生成新凭证，是否存在已红冲历史不阻断生成）。

**配套规则**：
1. **唯一性边界**：`sourceType + sourceId` 的唯一性约束作用域＝**未红冲凭证集合**（同一来源单据至多一张有效凭证）；**已红冲凭证不占用唯一性**——否则错账红冲后无法重新生成，违背红冲「作废重做」语义。违反唯一性（有效凭证在册仍强行新建）→业务失败（HTTP 200＋code 500＋中文提示）。此即分支②/④幂等与分支③放行的判定基础。
2. **关联关系**：①红冲凭证经 `reversedFromVoucherId` 指向原凭证（红冲＝负向分录＋原号 `-R`，沿用现状语义）；②原凭证、红冲凭证、重做凭证**均冗余携带 `sourceType + sourceId`**；③重做凭证为独立新号，与原凭证经同一来源单据键＋反查列表建立追溯链（原凭证↔红冲凭证↔重做凭证）。字段命名属设计示意，批次 8 契约定稿。
3. **红冲凭证复用来源单据标识**：**是**——红冲凭证同样携带 `sourceType + sourceId`，保证单据反查能列出全部历史凭证（含红冲）。
4. **单据反查区分原凭证与红冲凭证**：反查（GET `/api/finance/vouchers?sourceType=…&sourceId=…`）返回该单据**全部**凭证（含已红冲），以凭证状态枚举（`REVERSED`）＋`-R` 凭证号＋`reversedFromVoucherId` 区分原凭证与红冲凭证；页面「查看凭证」入口定位**当前有效凭证**（未红冲的最新一张），列表场景展示全部并带状态标签。
5. **业务类型×模板匹配**：按单据 `type` 匹配凭证模板——应收单（AR）→应收模板、应付单（AP）→应付模板、收款单/付款单→对应收付款模板（模板 `applicableTypes` 字段与模板 code 约定随批次 4 种子登记）；单据未命中模板时生成被拦（业务失败 code 500＋提示「未配置对应凭证模板」）。模板分录公式只做静态样例（批次 4 简化口径，流程方案 §7.4）。
6. **测试与演示验收**：层④单测六项——①分支①生成成功（201）、②分支②幂等返回原凭证（200）、③分支③红冲后允许再生成（新凭证，201）、④分支④幂等返回当前有效凭证（200）、⑤唯一性拦截（有效凭证在册时拒绝第二张）、⑥反查列表含原/红冲/重做凭证并正确区分；组件级用例——生成按钮双击仅发一次请求且结果符合当前分支语义；端到端演示验收**六条**＝①不重复生成、②单据可反查凭证、③生成凭证科目方向符合模板（原三条，O-01 §7.3）＋④重复点击返回原凭证（不报失败不生成第二张）、⑤反查跳转正确（列表过滤＋详情入口）（v1.1 增补两条）＋⑥**红冲后再次生成可重做，且原凭证↔红冲凭证↔重做凭证全链可追溯**（v1.2 增补一条）。

## 7. 页面层与路由设计

- **页面目录**：按业务域建目录（§3.2），每页一子目录；37 页清单、编号、优先级、验收口径一律以 O-01 v2 §2/§3 为准，本设计不重排。
- **路由与菜单**：`config/routes.ts` 按 `/op4` 下菜单树扩充，结构与流程方案 §2.3 一致（`/op4/workbench`、`/op4/vouchers` 常驻不动）。routes 属前缀外宿主配置＝**两仓触点**：公开仓每页面批次更新；内部项目侧路由/菜单/权限码由内部项目会话对应补齐（§12）。
- **通用范式组件（模式复用，零新依赖）**：查询区（Card＋inline Form）、ProTable 列表（全列 width＋scroll x max-content）、状态 Tag 字典映射、Popconfirm 操作确认、ProDescriptions 详情抽屉/弹窗、金额两位小数展示、DemoWatermark 演示标识、MockSubjectSelect 科目选择。骨架批次（批次 3）把「页面骨架统一」落成各页占位与范式约定，不新建组件库。
- **角色演示**：完整角色/菜单可见性演示归批次 11（原 D11）；制审分离演示所需的最小「演示操作人切换」（两个演示身份，写入制单人/审核人并校验不得同人为之）提前至批次 6 实现，随批次登记。

## 8. Mock 处理器层设计（层③）

- 文件按业务域一文件（§3.2），default 导出路由表对象；路径 path-to-regexp 精确匹配，未命中 `next()` 落代理。
- 平台约束（实测确认）：**mock 在 `max dev` 下默认启用**（关闭条件＝`MOCK=none`），仅 dev server 生效；处理器及其 import 链由 dev server Node 进程加载——**仅相对路径 import（`@/` 别名不生效）、禁 React/antd 组件文件、无 localStorage**；非 GET 自动解析 body。**据此 `MOCK=true` 属冗余设置，启动脚本不需要 cross-env（D2-03，见 §12）**。
- 处理器不写业务规则：校验/流转/计算全部调层④纯函数；处理器只做参数解析、调层④、组装信封——**HTTP 恒 200（v1.2 定稿）；创建类成功 code 201、普通成功 200、业务失败 code 500（§4-5）**。
- 内存仓库随 dev 进程存在；**mock 文件变动或 dev server 重启 → 模块重载 → 回种子**（平台行为，写进 README 已知限制）。
- `config.ts` 增 `mock: { include: ['mock/**/*.ts', 'src/pages/FinanceMock/mock/**/*.ts'] }`（批次 2）；include 通配形态以实际 dev server 行为冒烟验证为验收步骤。

### 8.1 真实后端代理与 Mock 退场方案（D2-04；阶段二·内部侧实施，本方案只登记不实施）

- **代理配置落点与负责仓库**：`proxy` 属宿主 dev 配置。公开仓独立运行＝`apps/web/config/config.ts` 的 `proxy` 键（**当前无此配置**，§2.1 实测）；内部项目集成环境＝内部项目仓对应 config（**内部侧·待核实**其现有 proxy 配置形态；本项目对该仓只读，不猜测、不代改）。
- **真实后端地址的配置方式**：proxy `target` 指向真实后端地址。公开仓不硬编码任何内部地址（公开内容红线）——公开仓侧如确需代理演示，地址经本地环境变量注入且配置文件不入仓；内部侧地址与配置约定待核实。
- **`MOCK=none` 时的实际请求去向**：mock 中间件整体关闭后，`/api/finance/**` 请求仅落到 dev server 自身——**当前公开仓无 proxy 配置，实际结果是 404/请求失败**。**「mock 不处理请求」≠「真实后端已接管」**；真实接管必须先配 proxy 并经 curl 验证。
- **两环境区分**：公开仓独立运行＝零后端演示，**永不接真实后端、不配 proxy**，演示一律 `max dev`（mock 默认启用）；真实后端代理与处理器退场只发生在**内部项目集成环境（阶段二）**。
- **处理器删除后如何保证请求到达真实后端（退场顺序）**：
  1. 先在集成环境配置 proxy 指向真实后端（内部侧实施）；
  2. `MOCK=none` 启动，curl 抽验目标端点经代理可达（此时处理器未删，仅作链路对照）；
  3. 按「后端每完成一个域端点删对应处理器」逐域删除，每删一域以 `MOCK=none` curl 回归该域请求确实落到真实后端；
  4. 处理器删净后页面零改动（层②按正式 Swagger 重生成，契约差异按总方案 §5.3 处理）。
  顺序错误（先删处理器后配 proxy）会让对应 `/api` 请求直接 404——本顺序作为阶段二验收前置写入登记。
- **登记**：本节全部配置改动属阶段二内部侧实施——列入两仓触点总表（§12 增行）与须授权事项（决策文档 v1.2 §2）；本任务与批次 0~12 均不实施、不修改任何 `config.ts`。

## 9. 内存仓库与纯函数层设计（层④）

- **基座 `db.ts`**：集合注册表（域→集合）、种子装载（惰性）、全局发号（跨域防重号沿用现状语义）、`reset()`（回种子）、`snapshot()/restore()`（供 demo 端点）；全部进程内存态。
- **域包结构**：`mock-data/<域>/` 内「仓库（集合存取＋域内发号）＋规则纯函数（校验/流转/聚合/计算）＋类型」。凭证域首做（批次 2），其余随批次同型扩展。
- **可复用纯函数清单（从现状保全）**：借贷平衡 `isBalanced`、状态机流转（含弃审扩充）、红冲生成（负向分录＋`-R`）、发号防重号、金额两位小数 `roundAmount`、核销未核销余额计算（批次 8）、折旧平均年限法月折旧计算（批次 9，演示口径＝(原值−残值)/寿命月，页面标注待财务确认）、试算平衡校验（批次 5）、结账检查清单（批次 10）。**批次 8 增补 F-4-03 规则纯函数：生成状态四分支判定、有效凭证唯一性校验、幂等返回、模板匹配（§6.4）**。
- **导出约定**：层④只被层③与测试 import；页面不直接 import 层④（页面取数一律走层②），保证切换真实后端时层④可整体退役。

## 10. 测试策略

1. **现状**：4 套 38 用例（FinanceMock 34＋excelExport 4），jsdom＋`global.localStorage` mock（`tests/setupTests.jsx`）；全部纯逻辑层，覆盖不到 V4 类组件交互缺陷。
2. **目标分层**：
   - ① 层④纯函数/仓库单测（jsdom 沿用，Node 语义）：凭证规则／账簿聚合／核销分配／折旧计算／试算平衡／结账检查／F-4-03 生成规则（§6.4 四分支）——每批次随域交付；
   - ② 契约 sanity 单测（§4.12）；
   - ③ 组件级测试（批次 0 起）：引入 `@testing-library/react`（devDependency，**须两仓同版本登记**＝TD-10）；首批用例＝V4 清单（§11.5）＋防重复提交用例（§5.3，批次 2 起）；
   - ④ 拦截器单测（批次 1）：信封 {200,201,0} 判定＋HTTP 非 2xx 行为（§5.1）；
   - ⑤ mock 链路冒烟（验收步骤，非单测）：dev server 起服务，curl 抽验 include 生效、信封/分页形状（含 createVoucher 成功信封 code 201 且 **HTTP 200——Mock HTTP 恒 200 断言**）、demo 端点；
   - ⑥ 页面验证：不进实施对话，收尾后新会话 `/verify` 实测（现行流程；演示源走 dev 启动，见 TD-16）。
3. **闸口径不变**：`pnpm tsc` 0 错误；改动文件 eslint＋prettier；jest 定向（`--findRelatedTests`）＋批次收口全量；**批次 2 起增「前缀内 `code === 200` 散写 grep＝0」验收项（D2-01）**。
4. **测试重构（批次 2）**：`voucherApi.test.ts`→层④凭证仓库用例（`db.reset()` 替代 `localStorage.clear()`，用例语义不变）；`storage.test.ts`→demo 快照校验用例；`seedBalance.test.ts` 仅改导入路径。

## 11. V4 修复方案（前置批次 0）

> 本节为修复批次的**设计输入**，全部内容在批次 0 实施并实证后才能称为已修复；本文不写为已解决。

### 11.1 复现路径与缺陷边界

登录 → `/op4/vouchers` → 新建凭证 → 经「新增分录行」添加行并填写（摘要/科目/金额）→ 再点「新增分录行」→ 既有行已填内容被清空（B1 两次复现）。伴生缺陷：初始第 1 行只读死行（无输入控件、无删钮）；弹窗取消后重开残留脏行（行键在、内容空）。

### 11.2 根因调查步骤（批次 0 内执行，结论随批次报告登记）

1. 只读排查锁定版 pro-components（3.1.15-2 fork）源码中 `EditableProTable` 的 recordCreator 路径（`newRecordType:'dataSource'`）与 Form 值同步机制（`node_modules` 只读）。
2. 候选假设（按嫌疑排序）：
   - **H1 内部 dataSource 与 Form 值失步**：creator 追加行时基于组件内部陈旧数据源重建数组，覆盖 Form 中已填行——与「新增行时清空既有行」现象吻合；
   - **H2 互斥 useEffect 回写竞态**：`Form.useWatch`＋`form.setFieldValue('entries', …)` 以普通对象整体替换行数组（`VoucherFormModal.tsx:64-92`），破坏 EditableProTable 行对象身份与编辑态注册，既有行回退为只读渲染（显示为空）；
   - **H3 行键生成缺陷**：初始行与新增行 `id` 均取 `Date.now()`（`emptyDraftRows`/`record`），同毫秒碰撞或 number/string 类型不一致导致行匹配失败。
3. 最小复现：组件级测试先写失败用例锁定根因（先红后绿）。

### 11.3 影响面排查（批次 0 必做并记录结论）

- 新建与编辑草稿共用同一 `VoucherFormModal`＋`EditableProTable`＋initialValues 注入路径（`:107-122`、`:267-284`）→ **「编辑既有草稿」预期同样受影响**（死行与互斥回写路径相同）；批次 0 内实测并记录结论。
- 查看态为纯展示（`readonlyEntryDataSource`），预期不受影响；实测确认。

### 11.4 修复方向（候选设计，按调查结论定稿）

- 弹窗自持分录行状态：`useState` 受控 `value`/`onChange` 直传 `EditableProTable`，互斥逻辑并入 onChange 同步处理（消除 useEffect 回写竞态＝H2）；
- `editableKeys` 受控并纳入初始行（消除死行）；
- 取消/重开依赖 `destroyOnHidden`＋受控状态随组件重建（消除脏行残留）；
- 提交时由受控状态组装 `VoucherInput`（表单字段仅保留头信息）。
- 约束：**不改 pro-components 版本、不加运行时依赖**；若调查证明需升级依赖，停下按 TD-10 同款流程报批。

### 11.5 组件级测试清单（批次 0 交付）

新建态加行后既有行内容保留；初始行可编辑可删除；借贷互斥双向清零；不平衡红字提示＋保存被拦（弹窗不关）；编辑草稿回显与保存；取消重开无残留；（若影响面证实）编辑态加行回归。

### 11.6 修复批次与页面回归验收标准

- **批次 0**（新增前置批，独立任务分支＋PR）；README「已知问题」随修复批撤除。
- 页面回归验收：①B1 V4 原路径复测通过（加行不清空、初始行可用）；②新建→草稿→审核→过账全链可用；③编辑既有草稿回归；④取消重开干净；⑤既有 38 用例回归通过。页面验证经 `/verify` 会话实测（不在实施对话整页实测）。

## 12. 工程改造与两仓触点总表

| # | 触点 | 公开仓动作（归属批次） | 内部项目侧动作（回该项目会话） |
|---|---|---|---|
| 1 | 前缀导入白名单 | 批次 2 前登记：允许 `@/services/finance` 导入（TD-11；本地 AGENTS.md 白名单＋泄露闸边界 lint 豁免行） | 同步登记同款白名单 |
| 2 | `config/config.ts` | 批次 1：`request:{}`、`openapi.finance` 入口；批次 2：`mock.include`；**proxy：公开仓无动作（独立运行零后端不配 proxy，§8.1）** | 对应补齐（未补前内部项目 dev 不受影响：include 缺失则前缀处理器不被扫描）；**阶段二：proxy 配置＋按域删处理器＋curl 回归（§8.1，须授权）** |
| 3 | `package.json` | 批次 1：devDep `@umijs/openapi`、脚本 `openapi`；批次 0：devDep `@testing-library/react`（TD-10）；批次 2：脚本 `start:finance-mock`（**＝`max dev`，mock 默认启用，无需 cross-env——D2-03**；如批准跨平台 `MOCK=none` 需求，另行登记 devDep `cross-env` 待授权） | 同版本 devDep 与脚本登记（catalog 无变化） |
| 4 | `routes.ts` | 各页面批次扩充 `/op4` 菜单树 | 对应批次补路由/菜单/权限码 |
| 5 | catalog | 无变化（antd 6.6.5／pro-components 3.1.15-2 不动） | — |
| 6 | `src/requestErrorConfig.ts`＋`app.tsx` request 块 | 批次 1 公开仓自建简化版（前缀外宿主文件，不同步；**导出 `isBizSuccess` 防御谓词——D2-01**） | 已有完整版，无动作（行为对齐以信封语义为准） |
| 7 | Mock 退场（阶段二） | 公开仓无动作（零后端演示环境，处理器永久保留） | **阶段二退场批：配 proxy→`MOCK=none` curl 验证→按域删处理器逐域回归（§8.1 顺序，须授权登记）** |

## 13. 已知限制与风险

| # | 限制/风险 | 影响 | 处置 |
|---|---|---|---|
| 1 | Umi mock 仅 dev server；生产构建不带 mock | 静态 dist 不再承载数据演示；页面验证与演示一律 dev 启动（`start:finance-mock`） | README 写明；演示入口调整登记 TD-16 |
| 2 | dev server 重启或 mock 文件变动即回种子 | 演示期间录入数据丢失；备份跨重启不保值 | README 写明；备份语义见 §6.3 |
| 3 | 层④为进程内存态 | 无持久化、无并发控制（多页签共享同进程数据） | 演示语义接受；正式后端重新实现（总方案 §十） |
| 4 | 层②生成物两仓各自生成 | 可能漂移 | 契约文件唯一事实源＋生成物禁手改；漂移检查纳入两仓对账习惯 |
| 5 | 生成器清目录规则（清 `serversPath/projectName` 下全部文件，仅 `_deperated` 豁免） | 生成目录内手工文件会被清掉 | 生成目录内不放手工文件；手工 mock 全在层③前缀内 |
| 6 | mock.include 通配形态与生成器入口写法未实测 | 批次 1/2 配置可能需调 | 均列为对应批次首项冒烟验证，验收含 curl 实测 |
| 7 | 演示数据被误认为真实财务规则 | 需求冻结风险 | 页面「演示数据/待确认」标注＋演示记录区分假设与确认（流程方案 §7.5）；**F-4-03 演示业务规则（§6.4，含红冲态四分支）全部按演示假设管理** |
| 8 | **`MOCK=none` 或处理器删净且未配 proxy ⇒ `/api` 请求 404/失败（D2-04）** | 误判「真实后端已接管」，排查浪费时间 | §8.1 退场顺序规范（proxy 先行＋curl 验证）；阶段二 README 说明 |
| 9 | **重复提交防线以前端为主，mock 除 F-4-03 外不做幂等（演示假设，D2-01）** | 测试覆盖外的极端路径理论上可重复提交 | §5.3 分批测试要求覆盖；正式后端阶段按真实后端幂等方案（内部侧） |

## 14. 与原始文档的对应

- 总方案 §十一 D2 要求的三份输出对应关系：《D2-FinanceMock 前端技术架构》＝本文 §3~§9；《D2-Finance OpenAPI 接口契约》＝本文 §4——**D2 实际交付的是契约设计规范，契约文件本体属批次 1 交付物（D2-06 边界，§4.0）**；《D2-Mock 数据设计》＝本文 §6。
- 原始 D3～D11 日计划**保持历史基准不动**（流程方案 §7.2 原文不改）；新排期见排期文档，其以本文架构为技术依据；已批准目标完成日（2026-12-30）的核对、技术基座与 P0 功能交付的分层（v1.2 澄清）见排期文档 §8（D2-02）。
- 需求 v1 §11 批 0~批 5 骨架与流程方案 D3~D11、总方案阶段 D3/D4 的映射沿用 O-01 v2 §6（引用不重排）。
