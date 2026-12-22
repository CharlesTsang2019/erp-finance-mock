> **公开脱敏归档版**：本文件由内部原始文档经确定性脱敏改写生成（2026-12-22 归档批次）。原文中的内部仓库名、内部 Git 服务地址、内部环境标识、真实公司名、内部邮箱与本地路径已替换为中性指代；原始原件与完整内部台账留存本地，不在本仓库。除脱敏替换与本头注外，正文按原文保留，版本、状态与审批信息以原头注为准（未经确认的方案均为草案，未标 APPROVED）。
> 脱敏替换口径与本批次归档总说明见 `reports/20261222_FINANCE_ARCHIVE_REPORT_v1.md`。

# FinanceMock GitHub 当前代码状态盘点报告

> 读取时间：2026-12-22 08:43–08:53（CST）　读取方式：只读
> 性质：代码盘点。方案口径只用于对照（§5、§6），不用于推断代码已实现；没读到的内容一律标「未知／未验证」（§8）。
> 证据标记：〔读〕＝本次逐文件读源码；〔测〕＝本次实际执行命令；〔API〕＝GitHub REST API／`git ls-remote`；〔记录〕＝引用既有报告或方案文件，未复核其正文。
> 本次未做：fetch／pull／merge／rebase／reset／clean／stash、切分支、安装依赖、构建、起浏览器、改任何受版本控制文件。

## 0. 结论速览

1. GitHub `main`（`69e4f3d4…`）只有 1 个文件：一行 README。没有 `package.json`、没有 `apps/web/`、没有任何工程文件——**独立项目壳在 GitHub 上尚未开始**。
2. FinanceMock 全部代码（16 文件／1999 行）在孤儿根提交 `sync/finance-mock`（`6af79c24…`）上，与 内部项目 main 的 `apps/web/src/pages/FinanceMock/` 同树（`06f7b39e…`）。
3. 该快照已是 内部项目 main 的祖先、前缀零偏离——**当前远端入站＝no-op**，不应造新提交。
4. 仓库共 2 个提交、2 个分支、0 个 PR、0 个 issue。
5. 模块现状：工作台＋凭证管理 2 页，数据层＝浏览器 localStorage 手写层（零 HTTP、零后端、零登录权限引用）。状态机／红冲／重置／备份导入导出／Excel 导出可用；**新建凭证有已验证的阻塞缺陷（V4，2026-12-18 页面验证 ❌），至今未修**。
6. 方案要求的契约文件、生成 Service、Umi mock、独立登录、README 说明、LICENSE：全部不存在。
7. 阶段完成度：B2 未开始（入站子任务 no-op）／D1 部分完成／D2 尚未开始／页面仅 2 页且有阻塞缺陷。
8. 推荐下一项任务：**B2——GitHub 独立项目壳**（§7）。

## 1. GitHub 仓库实际状态

| 项 | 值 | 证据 |
|---|---|---|
| 仓库地址 | `CharlesTsang2019/erp-finance-mock`（GitHub 公开仓，即本仓库；地址见本仓 README） | 〔API〕 |
| 可见性／默认分支 | Public／`main`；非 fork；建仓 2026-12-18T12:02:05Z | 〔API〕 |
| 读取时间 | 2026-12-22 08:43:13 CST（`ls-remote`）；08:45 前后 REST API 复核 | 〔测〕 |
| `main` HEAD | `69e4f3d4e77019f8c70757fe194a295ff685e015` | 〔API〕 |
| `sync/finance-mock` HEAD | `6af79c24207c1a0c37253e7e17d97f414aefa018` | 〔API〕 |
| 其他分支／tag／PR | 无其他分支、无 tag；PR 0 个（open 0、all 0；`ls-remote` 无 `refs/pull/*`）；issue 0 | 〔API〕 |
| API `pushed_at` | 2026-12-21T07:30:01Z——与 `main` 根提交重写后的 force push 时间吻合（见下） | 〔API〕 |

三个通道的 SHA 一致：`git ls-remote`（HTTPS 匿名）、REST API `branches`、本地克隆的 `origin/*` 引用。

**提交记录（全仓共 2 个，互无祖先关系）**

| 分支 | 完整 SHA | 作者／提交者 | 时间（+0800） | 提交信息 | 父提交 |
|---|---|---|---|---|---|
| `main` | `69e4f3d4e77019f8c70757fe194a295ff685e015` | 维护者（公开仓 noreply 身份） | 2026-12-18 20:02:07 | `Initial commit` | 无（根提交） |
| `sync/finance-mock` | `6af79c24207c1a0c37253e7e17d97f414aefa018` | 本地允许身份（syn167） | 2026-12-18 21:16:38 | `feat: 初始导入财务 Mock 模块（财务工作台＋凭证管理＋单测）`／`来源：apps/web/src/pages/FinanceMock @ 36cb4a18` | 无（根提交，孤儿） |

说明：

- `main` 的根提交在 2026-12-21 重写过一次：`254988d3` → `69e4f3d4`（署名由 QQ 邮箱改为 noreply；树同为 `1c0adf2636fbb005c50eb99a344a119db586ec60`〔测〕；作者／提交日期未变；重写后不再带 GitHub 网页签名）。内部项目侧 `公开仓远端 main` 引用日志为 `2026-12-21 15:30:12 +0800 fetch 公开仓远端: forced-update`〔测〕。B2 方案 V1.2 报告 §1 表、subtree 方案 `:227` 仍写 `254988d3`＝重写前快照（B2 报告附记已注明）；后续脚本固定 SHA 一律用 `69e4f3d4…`。
- `sync/finance-mock` 是孤儿根提交，**根目录即模块内容**，不是 `main` 的后代；它没有 `package.json`，从它切出的分支跑不起来。

**本地克隆工作区状态**（`本仓库`，2026-12-21 15:29 建立）

- `remote.origin.url`＝本公开仓地址，与上述仓库对应〔测〕。
- 当前分支 `main`，HEAD＝`69e4f3d4`；`git status --ignored -sb` 零条目；无 stash、无其他 worktree、无 tag；工作区只有 `README.md`（18 字节）与 `.git/`〔测〕。
- 本次未在该克隆执行 fetch；其两个分支引用与 `ls-remote` 一致，按 SHA 从对象库读取。

**与 内部项目 main 的关系**（内部项目 `origin/main`＝本地 `main`＝`a80ee2fefe7ffb1119864d9bbc259e939bf274cd`，工作树干净）

- `6af79c24…` 是 `origin/main` 的祖先（`merge-base --is-ancestor` 退出码 0）；入站合并提交 `424446301f87d79b560945784b39e43fd8aff043`（父 `36cb4a18ee70de545a8f00af1ef2213e5a7c9bc0`＋`6af79c24…`，2026-12-18 建链）在 main 历史内〔测〕。
- `origin/main:apps/web/src/pages/FinanceMock` 树哈希＝`06f7b39e394b68decd8813ef30e9944fcb7795d8`＝快照根树 → 前缀零偏离、零未同步改动〔测〕。
- `69e4f3d4…` 不是 内部项目 main 的祖先（`main` 只有一行 README，不需要进 内部项目）〔测〕。

## 2. 实际项目结构

**GitHub `main`**

```
69e4f3d4 (main)
└── README.md        # 全文一行：# erp-finance-mock
```

方案点名的根目录文件逐一核对：`package.json` ✗、lock 文件 ✗、`.npmrc` ✗、`.nvmrc`／`.node-version` ✗、TypeScript 配置 ✗、Umi Max 配置 ✗、`.github/`（Actions）✗、`.gitignore` ✗、LICENSE ✗——全部不存在〔测〕。

**GitHub `sync/finance-mock`**（＝内部项目 `apps/web/src/pages/FinanceMock/`）

```
6af79c24 (sync/finance-mock)   tree 06f7b39e
├── Workbench/index.tsx                 187 行   财务工作台
├── Vouchers/index.tsx                  294 行   凭证管理列表
├── Vouchers/VoucherFormModal.tsx       296 行   凭证新建／编辑／查看弹窗
├── Vouchers/voucherColumns.tsx         117 行   列定义、金额格式化、合计
├── components/DemoWatermark.tsx         15 行   「演示数据」水印
├── components/MockSubjectSelect.tsx     51 行   科目选择＋SUBJECT_MAP／subjectLabel
├── constants/index.ts                   41 行   状态标签／颜色、默认期间、发号格式、roundAmount
├── constants/seedSubjects.ts            29 行   科目种子 21 个
├── constants/seedVouchers.ts           173 行   凭证种子 5 张
├── services/types.ts                    72 行   类型＋ApiRes 信封
├── services/storage.ts                  97 行   localStorage 基座
├── services/mockApi.ts                  22 行   延迟＋信封外壳
├── services/voucherApi.ts              213 行   凭证业务（列表／保存／删除／审核／过账／红冲）
└── __tests__/  voucherApi.test.ts 207 行（15 用例）｜storage.test.ts 130 行（13）｜seedBalance.test.ts 55 行（6）
```

**前端工程清单（方案点名项，两分支合计）**

| 检查项 | GitHub 上的实际情况 |
|---|---|
| `apps/web/`、`apps/web/package.json`、`config/`、`src/app.tsx`、`src/access.ts`、`src/models/` | 不存在 |
| `src/pages/` | 只有模块自身 2 页（`FinanceMock/Workbench`、`FinanceMock/Vouchers`），在 `sync/finance-mock` 上 |
| `src/components/` | 只有模块内 `DemoWatermark.tsx`、`MockSubjectSelect.tsx` |
| `src/services/` | 只有模块内 `types/storage/mockApi/voucherApi`——**手写 localStorage 层，不是生成物** |
| 路由／菜单／布局 | 不存在；模块只硬编码一条跳转 `/op4/vouchers`（`Workbench/index.tsx:102`） |
| 登录／权限 | 不存在 |
| 启动入口／独立演示入口 | 不存在 |
| 是否依赖 内部项目 才能运行 | 目前是：唯一可运行载体＝内部项目 `pnpm dev` |

宿主侧对照（内部项目 main，非共享）：`apps/web/config/routes.ts:34-48` 的 `/op4` 条件段（`NODE_ENV !== 'production'` 才注册；`/op4` → redirect `/op4/workbench`；`/op4/workbench` → `./FinanceMock/Workbench`；`/op4/vouchers` → `./FinanceMock/Vouchers`）。宿主的 `config/`、`src/app.tsx`、`src/access.ts` 中与 FinanceMock 相关的引用只有这一处〔测〕。

## 3. 已提交功能清单

判定依据：16 个文件全部读过〔读〕；浏览器行为引用 2026-12-18 页面验证报告 `内部项目仓 内部验证记录/erp-finance-mock-integration/page-b1.md`〔记录〕；单测为本次实跑〔测〕。

### 3.1 已实现（代码＋单测，页面验证通过）

| 功能 | 位置 | 证据 |
|---|---|---|
| localStorage 基座：`finMock.*` 命名空间，读（缺失／损坏时重灌种子）／写／发号／重置／导出快照／导入（校验种子版本、拒绝非前缀键） | `services/storage.ts` | `storage.test.ts` 13 用例通过；V7 ✅ |
| 凭证业务：列表（period／status／摘要 keyword 过滤，新号在前）、单查、新建／编辑（仅 DRAFT）、删除（仅 DRAFT）、审核 DRAFT→APPROVED、过账 APPROVED→POSTED、红冲 POSTED→REVERSED＋生成红字凭证（负向分录、`-R` 后缀） | `services/voucherApi.ts` | `voucherApi.test.ts` 15 用例通过；V5／V6／V8 ✅ |
| 借贷平衡校验（合计借＝合计贷且＞0，两位小数） | `services/voucherApi.ts:41-51` | 单测 3 例；V4「不平衡保存被拦」✅ |
| 种子：科目 21 个（一级 19＋二级 2）、凭证 5 张（DRAFT×2／APPROVED×1／POSTED×2，期间 2026-12） | `constants/seedSubjects.ts`、`seedVouchers.ts` | `seedBalance.test.ts` 6 用例通过 |
| 财务工作台：4 张统计卡（凭证总数／待审核／已过账／当期借贷发生额）、待审核列表（最近 10 张）、「去凭证管理」跳转、重置／导出备份／导入备份 | `Workbench/index.tsx` | V2／V7 ✅ |
| 凭证管理列表：查询表单（期间月选／状态／摘要）、定宽表格、工具栏（新建凭证、导出 Excel）、按状态显隐操作列（草稿＝编辑／审核／删除；已审核＝过账；已过账＝红冲；全部＝查看） | `Vouchers/index.tsx` | V3／V6 ✅ |
| 编辑弹窗的表单机制：借贷互斥（填借清贷／填贷清借）、实时合计、不平衡红字提示、必填校验、加行／删行（行数±1） | `Vouchers/VoucherFormModal.tsx:64-157`、`:267-284` | V4 各子项 ✅（但见 3.2） |
| Excel 导出（8 列，经宿主契约文件 `@/utils/excelExport`） | `Vouchers/index.tsx:132-161` | V3 ✅ |
| 刷新后状态保持 | localStorage 持久化 | V8 ✅ |
| 「演示数据」水印层 | `components/DemoWatermark.tsx` | V2（层存在；文字为位图未读回，转手测） |

### 3.2 已实现但存在已验证缺陷（不可用）

- **新建凭证流程**：`VoucherFormModal` 点「新增分录行」会把既有行已填内容（摘要／科目／金额）全部洗空（2 次复现）；另初始第 1 行是 read 态死行（无输入控件无删钮）、弹窗取消后重开残留脏行 → 平衡凭证需≥2 行，**新建流程实际不可用**（page-b1.md V4 ❌，2026-12-18）。相关代码区：`VoucherFormModal.tsx:43-46`（初始行）、`:272-277`（新增行 `record`）〔读〕。
- 缺陷仍在的依据：页面验证之后前缀只有 1 个纯注释提交 `36cb4a18`〔测〕；GitHub 快照即该代码（同树）〔测〕。
- 未知的部分：根因未排查（本次未起浏览器）；编辑既有草稿是否同样受影响，验证报告未区分。

### 3.3 部分实现／占位

- **期末检查**：工作台只有一张占位卡片（`Workbench/index.tsx:177-181`，文案「占位：期末结账前检查凭证是否全部过账（后续批次实现）」）。
- **会计科目**：只有种子常量，无增删改查；`FIN_MOCK_KEYS.subjects` 已定义但业务层从不写入（仅单测用到）〔读〕。
- **页面间共享数据**：两页共用同一 localStorage 键，但无跨页通知——工作台在挂载时重读（`Workbench/index.tsx:46-48`）；凭证页内每次操作后 `loadRows()` 刷新（`Vouchers/index.tsx:42-58`）；多页签并发「后写者胜」（`services/storage.ts:6` 自述为已知限制）。

### 3.4 尚未发现实现

- 需求 v1 七组（工作台、基础设置、总账、应收应付、固定资产、报表、数据导入）中，有代码的只有工作台（部分）和总账下的凭证管理 1 页；其余页面在代码中均不存在。逐页核对缺 O-01 映射表（§8-7）。
- 方案层要求且代码中不存在：`contract/finance-openapi.json`、`mock/` 处理器、`FinanceAPI` namespace、`src/services/finance/`、`mock.include`、`start:finance-mock`、独立登录／布局／路由、README 使用说明、LICENSE、CI。

### 3.5 仅有页面框架

- 无「只有静态布局、没有交互」的页面：现有 2 页均有完整交互逻辑〔读〕。

### 3.6 无法验证

- 今日代码在浏览器中的实际交互（沿用 12-18 结论，当时环境为 内部项目 宿主 `main@1e7429d7`）。
- 查看弹窗内容渲染：验证报告只核了各态「查看」按钮存在（V6），未单列弹窗内容。

### 3.7 代码中的临时实现标记（全量 grep）

| 位置 | 内容 |
|---|---|
| `services/types.ts:58` | 注释「信封形状…后续可平替真 HTTP service」 |
| `Workbench/index.tsx:14`、`:179` | 「期末检查占位」 |

无 `TODO`／`FIXME`／`HACK` 标记〔测〕。

## 4. 技术实现现状

### 4.1 版本

GitHub 仓内没有 `package.json`／lock，**版本无从读取**。下表是模块当前唯一可运行载体（内部项目 宿主）的实际配置。

| 项 | 值 | 来源 |
|---|---|---|
| React | 18.3.1 | `apps/web/package.json`；本机 `node_modules` 实测 18.3.1 |
| Umi | `@umijs/max` 4.6.82（`@umijs/plugins` 4.6.82） | 同上；实测 4.6.82 |
| Ant Design | 6.6.5（仓根 `pnpm-workspace.yaml` catalog，经 overrides 统一） | catalog；实测 6.6.5 |
| Pro Components | 3.1.15-2（catalog；fork 版） | catalog；实测 3.1.15-2 |
| `@ant-design/icons` | `^6.3.2` | `package.json` |
| dayjs | 1.11.14 | `package.json` |
| xlsx | 0.18.5（宿主契约文件 `excelExport` 的依赖） | `package.json` |
| antd-style | `^4.1.0`（宿主契约文件 `useDetailModalStyles` 的依赖） | `package.json`；实测 4.1.0 |
| TypeScript | 5.8.2 | `package.json` |
| Jest | `^29.7.0`＋`jest-environment-jsdom ^29.7.0` | `package.json`；实测 29.7.0 |
| Node 约束 | 内部项目 `engines.node >=16.0.0`（下限未验证）；已验证环境 Node 22.23.1 | `package.json`；本机 `node -v` |
| pnpm | 无声明、无 `packageManager` 字段；lock 未入库（内部项目仓根与 `apps/web` 均无）；本机 10.32.1 | 仓库核对；本机实测 |
| `.npmrc`／`.nvmrc`／`.node-version` | 内部项目 也没有 | 仓库核对 |

模块实际 import 的 npm 包只有 5 个：`react`、`antd`、`@ant-design/icons`、`@ant-design/pro-components`、`dayjs`，外加 `@umijs/max`（仅 `history`）〔读〕。

### 4.2 模块对宿主的耦合（16 文件全量 import 核对，共 4 处）

| 耦合点 | 位置 | 宿主文件 | 可移植性 |
|---|---|---|---|
| `history`（`@umijs/max`），硬跳 `/op4/vouchers` | `Workbench/index.tsx:3`、`:102` | — | 需 Umi 运行时；壳须提供同路径路由 |
| `downloadExcelWorkbook` | `Vouchers/index.tsx:16` | `src/utils/excelExport.ts`（80 行，仅依赖 xlsx） | 自包含单文件，可拷贝 |
| `ProDescriptions` | `Vouchers/VoucherFormModal.tsx:7` | `src/components/ProDescriptions/index.tsx`（180 行，仅依赖 react＋pro-components） | 自包含单文件，可拷贝 |
| `useDetailModalStyles` | `Vouchers/VoucherFormModal.tsx:13` | `src/styles/useDetailModalStyles.ts`（75 行，仅依赖 antd-style） | 自包含单文件，可拷贝 |

模块代码内：无 HTTP 调用（无 `request`／`fetch`）、无 `useModel`／`access`／权限码／token 引用；`storage.ts` 之外唯一的浏览器 API 是 `document.createElement('a')`（`Workbench/index.tsx:60`，下载用）〔测〕。4 处耦合与 subtree 方案 §3.4 导入白名单逐项一致〔记录〕。

### 4.3 路由／菜单／权限

- GitHub：无。
- 内部项目：`/op4` 段 dev-only 条件注册（`config/routes.ts:34-48`），在登录态布局内，需宿主登录；生产构建不含。宿主侧遗留：12-18 验证 V1 ❌——顶部系统切换器显示字面 `workbench`、首页系统卡片空标题不可点；其后 `routes.ts` 无提交〔测〕。

### 4.4 数据访问／Mock 机制

- 形态：页面 → `services/voucherApi.ts`（业务规则＋localStorage 读写＋120ms 模拟延迟）→ `services/storage.ts`（`finMock.*` 键）；信封 `{ code, message, data }`（`services/types.ts:58-63`）。
- 无 HTTP 层、无 Umi mock、无 OpenAPI。内部项目 `config/config.ts:135-145` 的 `openAPI` 只有 1 个入口（主 API），无 `mock` 配置键；内部项目 无 `apps/web/mock/` 目录、无 `src/services/finance/`〔测〕。
- 两处分层瑕疵（方案 A-2 已点名，现状未改）：`services/voucherApi.ts:13` 绕过 storage 直读 `localStorage`；`:2` 从 React 组件文件 `MockSubjectSelect.tsx` 取 `SUBJECT_MAP`〔读〕。

### 4.5 测试机制

- 3 个纯逻辑测试文件共 34 用例；配置＝`@umijs/max/test` 的 `createConfig`＋`configUmiAlias`，jsdom。无组件级／页面级用例——V4 这类交互缺陷测试覆盖不到〔读〕。
- 本次实测：`node_modules/.bin/jest src/pages/FinanceMock src/utils/excelExport --ci` → 4 套 38/38 通过（模块 34＋excelExport 4），16.3s，退出码 0；跑后工作树仍干净。日志 `/tmp/fm-audit-B6jTaRvz/jest.log`〔测〕。

### 4.6 启动／构建入口

- GitHub：无。
- 内部项目 宿主（`apps/web` 内）：`pnpm dev`＝`start:dev`＝`cross-env REACT_APP_ENV=dev MOCK=none UMI_ENV=dev max dev`（默认 `MOCK=none`）；`pnpm build`＝`max build`；`pnpm openapi`＝`max openapi`；`pnpm jest`。

### 4.7 独立运行能力判定（按配置推断，未安装未构建）

| 问题 | 判定 | 依据 |
|---|---|---|
| 可独立安装依赖 | 否 | 无 `package.json`／lock |
| 可独立启动 | 否 | 无工程文件 |
| 可独立构建 | 否 | 同上 |
| 依赖 内部项目 后端 | 模块代码不依赖（零 HTTP）；但唯一运行载体需后端登录 | §4.2；page-b1.md「验证过程未写 内部数据库任何表」 |
| 依赖 内部项目 数据库 | 否 | 同上 |
| 依赖 内部项目 登录和权限 | 模块代码不引用；当前载体下需登录 | §4.2 |
| 有独立 Mock 登录或演示机制 | 无 | — |
| 根／应用／工作区配置不一致 | 不适用（GitHub 无配置）；内部项目侧：workspace 在仓根（catalog 管 antd／pro-components）、lock 未入库、Node 下限未验证 | §4.1 |

## 5. 与既有方案的差异

| 方案要求 | 当前代码实际情况 | 差异 | 建议 |
|---|---|---|---|
| 独立可运行项目（独立 install／启动／构建，不依赖 内部项目） | `main` 仅一行 README；模块只能在 内部项目 `pnpm dev` 里跑 | 整体缺失 | B2 建壳 |
| 独立路由及演示入口（`/user/login` mock 登录＋`/op4/**`＋404） | 不存在 | 整体缺失 | B2 建壳 |
| 财务工作台 | 1 页：统计卡、待审核列表、数据管理可用；期末检查为占位 | 占位项待做 | 保留，占位随后续页面批补 |
| 凭证管理 | 列表／状态机／红冲／导出可用；新建流程被 V4 阻塞 | 阻塞缺陷 1 个 | 壳落地后的首个 PR 修 V4 |
| 统一 Mock 数据（种子＋仓库，单文件契约驱动） | 有统一种子常量与单一 localStorage 层，两页共用 | 形态不同：浏览器 localStorage 而非 Node 仓库；`SUBJECT_MAP` 在组件文件 | D2 改造时落 |
| 统一数据访问层（四层：页面→生成 Service→mock 处理器→仓库＋纯函数） | 页面直接 import 手写 `services/voucherApi.ts` | 未开始 | D2 |
| OpenAPI 契约（`contract/finance-openapi.json`） | 不存在 | 未开始 | D2 |
| 生成 Service（`FinanceAPI`、`src/services/finance/`） | 不存在；宿主 `openAPI` 仅 1 个入口 | 未开始 | D2 |
| Umi Mock（`FinanceMock/mock/`＋`mock.include`＋`start:finance-mock`） | 不存在；宿主 `start:dev` 默认 `MOCK=none` | 未开始 | D2 |
| 测试体系 | 34 用例纯逻辑全过；无组件级用例 | 覆盖缺口：交互（V4 即例） | 修 V4 时补组件级用例；D2 按方案改测纯函数＋内存仓库 |
| README 使用说明 | 仅标题一行 | 整体缺失 | B2 |

需要后续确认的问题（不是差异，列出供定夺）：

1. **壳首批进 `main` 的方式**：subtree 方案 §四 2.6 写「推 origin main 前停下等确认」后直推；B2 调整建议 A-1／修订补充 V1.1 写「功能改动一律经 PR、只用 merge commit」。两者取哪个，需在 B2 方案定稿时写明（V1.2 现为「待用户最终定稿」）。
2. **V4 修复的批次位置**：现有排期里没有它的位置；它阻塞独立运行验收 §7.4 第 5 项「新建…可用」。

## 6. 当前阶段完成度

| 阶段 | 状态 | 依据 |
|---|---|---|
| **B2** GitHub 独立项目壳及真实 Subtree 入站 | **未开始**（入站验证子任务＝no-op） | `main` 无壳、README 无规程段；`sync/finance-mock` 仍是纯运输分支（孤儿单提交，跑不起来）；当前远端快照已在 内部项目 main（祖先＋同树）→ 入站应报 no-op，不造新提交。前置：克隆已完成（12-21）；B2 方案 V1.2／修订补充 V1.1「待用户最终定稿」；公开发布前置检查中的权利人确认未见闭环记录；分支保护未知（§8） |
| **D1** 需求拆解与项目盘点 | **部分完成：可复用成果在，缺口未补** | 可复用：①技术盘点 `内部项目仓 docs/requirements/ERP_Finance_Mock_项目技术盘点.md`（内部项目 main，449 行，八节，基线 618fe6cc）；②B2 检查报告＋调整建议 A-1～A-12；③总方案修订补充 V1.1；④需求 v1 `内部项目仓 docs/requirements/finance-module-requirements.md`＋xlsx；⑤A-3 十四项映射、A-5 阶段映射；⑥本报告。缺口：流程方案 O-01《页面清单与需求映射表》未找到成文成果，需求 v1 逐页与现有代码的映射未做 |
| **D2** 架构与接口契约 | **尚未开始** | 契约文件、生成入口、`FinanceAPI`、`src/services/finance/`、`mock/`、`mock.include`、`start:finance-mock` 全部不存在；页面直连手写层。可借用件：`ApiRes` 形状、方案 A-2 已写的 `services/` 拆分盘点 |
| **后续页面开发** | **仅 2 页有代码；新建凭证阻塞** | 见 §3。代码显示的先后依赖：V4 修复先于任何凭证相关演示；D2 先于继续加页（方案 A-2：越晚切越贵）；其余页面排期依赖 D1 缺的 O-01 映射表 |

## 7. 推荐的下一项任务（只推荐一个）

**B2：GitHub 独立项目壳**（subtree 方案 §四 阶段 2 的 2.2～2.7；验收按 §7.4 与 B2 调整建议 A-6）

- **任务目标**：让 GitHub 克隆做到独立 install／启动／构建／展示财务模块（`/user/login` mock 登录＋`/op4/workbench`、`/op4/vouchers`＋404）；`main` 经 `subtree add` 接入共享前缀并带上 `6af79c24` 血缘；README、LICENSE（MIT＝拟定方向，截至 2026-12-22 未落盘未生效）、`.gitignore` 落盘；A-11 真实入站验证按本次结论报 no-op。
- **为什么是它**：①它是 GitHub 侧一切开发的前置——阶段一共享前缀只在 GitHub 侧开发，而现在 GitHub 侧没有可运行环境，V4 修复、D2 改造、新页面都无法在 GitHub 侧验证；②D2 的双仓验收要求两仓各自 `openapi`／`tsc`／`build`，壳不存在则 D2 无法验收；③D1 以文档为主、不占 GitHub 工作区，可并行，不在关键路径上。
- **前置条件**：(a) B2 方案 V1.2／修订补充 V1.1 定稿；(b) 公开发布前置检查中「代码公开发布权限」「内部项目 版权与授权」两项的权利人确认；(c) 壳首批进 `main` 的方式定夺（§5 问题 1）；(d) 执行时重做一次本次的 SHA 与祖先核对（固定 `69e4f3d4…`／`6af79c24…`）。
- **预计修改范围**（全部在 GitHub 仓库，内部项目 零改动，共享前缀内零改动）：
  - 新写：仓根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`（入库）、`README.md`（改写）、`LICENSE`、`.gitignore`；`apps/web/` 下 `package.json`、`tsconfig.json`、`jest.config.ts`、prettier／eslint 配置；`config/config.ts`、`config/routes.ts`、`config/defaultSettings.ts`；`src/app.tsx`（mock 会话＋ProLayout＋antd `<App>`）、`src/constants/session.ts`、`src/typings.d.ts`、`src/global.less`、`src/pages/User/Login/index.tsx`、`src/pages/404.tsx`、`tests/setupTests.jsx`。
  - 拷贝 3 个契约文件：`src/utils/excelExport.ts`（＋`.test.ts`）、`src/components/ProDescriptions/index.tsx`、`src/styles/useDetailModalStyles.ts`。
  - 经 `git subtree add --prefix=apps/web/src/pages/FinanceMock origin sync/finance-mock` 接入 16 个模块文件（双亲合并提交）。
- **涉及的文件**：见上；清单蓝本＝subtree 方案 §3.2。
- **验收方式**：subtree 方案 §7.4 六项（干净环境 `pnpm install`；`pnpm tsc` 0 错；`pnpm jest src/pages/FinanceMock src/utils` 4 套全过；`pnpm build` 后 dist 敏感串 grep 为空；`pnpm dev` 登录→两页可用；Network 无 `/api` 请求），加 A-6 的版本对齐、`engines` 实测落盘、README／LICENSE／仓名一致性核对、A-11 入站 no-op 记录。**§7.4 第 5 项含「新建…可用」，受 V4 阻塞，预计只能部分通过——届时如实记「新建不可用（V4，待修）」，不放宽。**
- **是否需要真实 Git 操作**：是——建分支提交壳、`subtree add` 产生合并提交、经 PR（merge commit）或经确认直推进 `main`、网页设分支保护；推 `main` 前须用户确认。内部项目侧无写入（入站 no-op）。

## 8. 尚未验证的内容

1. **浏览器实际交互**：本次未起 dev server／浏览器；交互结论沿用 2026-12-18 页面验证（当时代码与今日快照只差 1 个纯注释提交）。
2. **V4 根因与波及面**：未排查；编辑既有草稿是否同样受影响未知。
3. **查看弹窗内容渲染、水印文字**：验证报告未单列／转手测，状态未知。
4. **GitHub 分支保护与合并方式设置**：API 未授权（401），本机无 `gh`，未核对。
5. **公开发布前置检查**（权利确认、第三方依赖许可证）：状态未知。
6. **独立 install／build 可行性**：未安装未构建；Node 最低版本未实测；内部项目 lock 未入库，独立仓需自行生成 lock，干净环境能否装成未验证。
7. **需求 v1 逐页完成度**：O-01 页面清单与需求映射表未找到，无法逐页核对七组覆盖情况；§3.4 的「尚未发现实现」只表示代码里没有，不表示需求条目已逐条核过。
8. **既有文档正文**：技术盘点文档只核了标题与规模（八节齐全），正文未重读；B2 方案 V1.2 只读了与本次对照有关的段落（A-1、A-2、A-5、A-6、批次表）。
9. **宿主侧 V1 缺陷现状**（系统切换器显示 `workbench`）：其后 `routes.ts` 无提交，推断未修，未实测。

---

附：本次读取用的快照导出目录 `/tmp/fm-audit-B6jTaRvz/`（`main/`、`sync/`、`jest.log`），可删。
