# FinanceMock 前置批次1（契约与生成链路）交付报告 v1

> 日期 2026-12-27｜分支 `feat/finance-batch1-contract-pipeline`｜方案 `plans/finance-batch1-contract-pipeline-plan.md`（本地）｜状态 DRAFT

## 1. 范围与基线

- 基线 `main @ 70dafff`（2026-12-26，与方案定稿基点一致）；分支三提交 `bab0c03`／`09f0648`／`b44029f`。
- 交付：契约首版（voucher 域 9 端点）＋契约 sanity 单测；`max openapi` 生成链路（devDep `@umijs/max-plugin-openapi@2.0.3`＋`swagger-ui-dist@^4.19.1`，Q2 授权内）；请求底座（`request:{}`＋`requestErrorConfig.ts`）＋信封判定纯函数（`utils/bizEnvelope.ts`）；README 两处；本报告。

## 2. 冒烟实测结论（R1～R7＋实施新增 R8/R9 逐项）

| # | 风险点 | 结论 |
|---|---|---|
| R1 | swagger-ui-dist 须直接声明 | **实测＝方案**：dev 编译成功，未报依赖解析错误 |
| R2 | 生成物文件名与类型名形态 | **实测＝方案**：`index.ts`／`typings.d.ts`／`voucher.ts` 三文件，`declare namespace FinanceAPI`＋`<operationId>Params`，与 §4.11 一致 |
| R3 | `defineConfig` 对 `openAPI` 键过 tsc | **实测＝方案**：tsc 0 错误，未走退路 |
| R4 | 启用 request 后 .umi/.umi-test 重生成 | **实测＝方案**：`max setup` 重生成 `.umi`；`.umi-test` 由 jest 运行时再生（含 request 导出后测试全绿） |
| R5 | pnpm 10 构建脚本审批 | **实测＝方案**：install 无需审批，+46 包 |
| R6 | 生成器对参数内 $ref 与枚举 | **实测＝方案**：`status` 参数生成 `status?: VoucherStatus`，未走内联枚举退路 |
| R7 | lockfile 变动使登记误报行号漂移 | **实测＝方案**：命中仍是已登记节点与字段（lockfile 内已登记的邮箱占位串与 integrity 片段），行号漂移在预期内 |
| R8（新增） | umi 4.6.82 不自动加载 max-plugin-openapi | **偏离**：`max setup` 报 `Invalid config keys: openAPI`。处置＝config.ts 显式注册 `plugins: ['@umijs/max-plugin-openapi']`（零新增依赖，不越 Q2 授权；内部项目实为经 `umi-presets-pro` preset 注册，方案 §3.1 踩点漏计）；AskUserQuestion 无答复后按推荐继续，已回写方案 §4.4/§8.1 |
| R9（新增） | jest 的 babel 变换链路拒绝「导入绑定用于类型标注」（type-only 导入与 `as X` 断言均在内） | **偏离**：§4.7/§4.8 定稿的 `@umijs/max` 类型导入在 jest 图内不可用。处置＝`requestErrorConfig.ts` 改本地 any 签名（app.tsx 保持定稿原样）、测试改本地结构类型＋`toMatchObject`（断言与覆盖不变） |

## 3. 修改文件清单

- 新增：`apps/web/src/pages/FinanceMock/contract/finance-openapi.json`、`__tests__/contract.test.ts`、`apps/web/src/services/finance/{index,typings.d,voucher}.*`（生成物）、`apps/web/src/utils/bizEnvelope.ts`、`apps/web/src/utils/bizEnvelope.test.ts`、`apps/web/src/requestErrorConfig.ts`
- 修改：`apps/web/config/config.ts`（request＋openAPI＋plugins）、`apps/web/src/app.tsx`（request 运行时导出）、`apps/web/package.json`（脚本＋两 devDep）、根 `package.json`（openapi 脚本）、`apps/web/.prettierignore`（忽略生成物）、`pnpm-lock.yaml`、`README.md`

## 4. 闸证据

| 闸 | 命令 | 结果 | 日志 |
|---|---|---|---|
| 类型检查 | `pnpm tsc` | exit=0（0 错误，基线一致） | plans/.verify/finance-batch1-contract-pipeline/fm-b1-tsc.log |
| lint | eslint 9 文件（含 3 生成物） | exit=0（0 问题） | fm-b1-eslint.log |
| 格式 | prettier --check 同批＋两处 package.json＋契约 JSON | 全部通过 | 对话内输出 |
| 单测 | `pnpm jest src/pages/FinanceMock src/utils` | Tests: 117/117，Suites: 11/11（基线 97/9 零回归＋契约 9＋信封 11） | fm-b1-jest-full.log |
| 生成幂等 | `pnpm openapi` 二次执行 | 三文件内容 sha256 相同（61a61a14…） | fm-b1-openapi2.log |
| 构建 | `pnpm build` | exit=0，dist 36 文件 | fm-b1-build.log |
| dist 扫描 | fm-scan dist | exit=0（6 命中全登记） | fm-b1-scan-dist.log |
| 泄露闸 §4.1 | 四条原始 grep＋全历史＋作者＋边界 lint | IP/密码 0；邮箱与 hj 命中均为已登记节点（FP-01/02/03/05，行号漂移）；全历史命中＝既有报告引用登记描述文字（fm-scan 判定全登记）；作者＝syn167＋公开身份；边界 lint 0 行 | fm-b1-scan-*.log |
| 泄露闸 §4.2 | fm-scan tree/history | exit=0 ×2（untriaged=0） | fm-b1-scan-tree.log、fm-b1-scan-history.log |
| dev 冒烟 | `PORT=8001 pnpm dev` | 编译成功；`/umi-plugins_finance.json`＝200、JSON 可解析、6 paths 含 vouchers；`/user/login`＝200；已停进程 | fm-b1-dev-smoke.log |

## 5. 生成物清单与幂等证据

- `apps/web/src/services/finance/`：`index.ts`（默认导出 `{ voucher }`）、`typings.d.ts`（`FinanceAPI` 命名空间：9 Schema＋9 Params 类型）、`voucher.ts`（9 函数；`createVoucher` 只收 body，其余收 params）
- 幂等：连续两次 `pnpm openapi` 后 `cat 三文件 | sha256sum` 均＝`61a61a14…`（无漂移）

## 6. 两仓触点（共享模块来源项目侧的后续动作，本仓只读未动）

①同前缀路径落契约文件（随 Subtree 入站）；②其 `config.ts` 增同款 `openAPI` 入口＋openapi 插件接线（来源项目经 `umi-presets-pro` preset 注册，无需 plugins 键）；③执行其 openapi 脚本生成 `src/services/finance/`；④批次2 前登记接口 Service 导入白名单。

## 7. 验收对照（§5 清单）

1 tsc 0 ✓；2 eslint/prettier 全过 ✓；3 jest 117/117、11 套、零回归、新增含 200/201/0 放行与 500/HTTP/网络错误提示 ✓；4 openapi 成功、二次生成无漂移 ✓；5 前缀内 0 处消费 ✓；6 页面零改动（前缀 diff 仅契约与 sanity 两文件）✓；7 dev 冒烟 ✓；8 build＋dist 扫描 ✓；9 泄露闸全过 ✓。

## 8. 遗留事项

- 页面验证 5 条（AI 2／手测 3）：AI 项 2/2 过（2026-12-27 `/verify`，报告 `plans/.verify/finance-batch1-contract-pipeline/page-1.md`）；手测 3 项待用户过目。
- R8/R9 两处偏离登记供审查确认；ChatGPT 第三轮复核意见若触及本批产物，另开返修小批（Q1 口径）。
- 本批产物未被消费，批次2 调研须先复核契约形状与 §10 衔接面（mockApi 部分退役等）。

## 9. 定点修复（2026-12-27，审查意见 F1～F3）

**F1（信封判定收紧，必须修复）**：`ensureBizSuccess` 的「非对象放行」语义收窄——除明确二进制文件流（Blob／ArrayBuffer）外，JSON 响应必须是成功信封：null／undefined／字符串／数字／布尔／数组／缺 code／未知 code 一律抛 BizError（接口契约规定全部 JSON 响应为业务信封）。测试同步更新：原「文件流等非信封响应放行」拆为「二进制放行」与「八种非信封值全部拒绝」两用例。

**F2（契约请求体校验）**：契约测试新增两用例——createVoucher／updateVoucher 的 requestBody 必填且 `$ref` 指向已定义的 `VoucherInput`；其余端点不携带请求体。

**F3（请求运行时集成验证）**：新增 `src/utils/requestRuntime.integration.test.ts`（7 用例）。实现方式：经 `.umi-test` 插件管理器加载真实 umi request 运行时（axios 实例），响应拦截器与错误处理器来自 `src/app.tsx` 的 request 导出（真实接线，非测试自建管道）；网络层以 axios 自定义 adapter 承载。覆盖：200／201 信封放行且不提示；业务失败信封 reject BizError＋统一提示后端 message 恰一次；非信封 JSON（null／字符串体）经真实管道同样拒绝并默认提示（F1 语义）；HTTP 500 提示带状态码；二进制 blob 放行；无响应错误提示网络异常。**限制说明**：jsdom 下直连本地 HTTP 有 CORS 限制，网络层用 adapter 承载（HTTP 500 需按 axios 0.27 settle 语义以携带 response 的 reject 模拟）；真实网络链路由 dev 冒烟（本报告 §4）、`/verify` AI 项（2/2 过）与页面手测覆盖，批次2 页面切生成 Service 后在 dev 下持续端到端验证。

**保留项**：R8 插件显式注册方案与 R9 本地类型兼容处理均未动，无无关重构。

**修复后闸证据**：`pnpm tsc` exit=0；eslint 4 文件 0 问题；prettier 全过；全量 jest **127/127（12 套）**＝原 117＋信封净增 1＋契约 2＋运行时集成 7；`pnpm openapi` 二次生成 sha256 与批次1 一致（61a61a14…，生成物未动）；`pnpm build` exit=0。日志 `plans/.verify/finance-batch1-contract-pipeline/fm-b1f-*.log`。

## 10. 定点修复第二轮（2026-12-27，F1 尾差补齐）

**范围**：仅 `isBizSuccess`／`ensureBizSuccess` 的完整性校验与边界测试——F2／F3／OpenAPI 契约／生成 Service／R8／R9 均未动，`git diff <上轮基点>..HEAD` 仅两文件。

**修复内容**：`isBizSuccess` 原只查 code，`{code:200}` 等不完整信封会误判成功。现要求：①非 null、非数组对象；②code／message／data 三字段齐备（`data` 允许 null 但字段必须存在）；③code ∈ {200, 201, 0}；④message 必须为字符串。`ensureBizSuccess` 相应区分：完整失败信封仍用后端 message 提示；不完整信封（含缺字段的 `code:200`）按协议违规抛 BizError 并用默认提示「操作失败，请稍后重试」。Blob／ArrayBuffer 放行不变。

**新增边界测试**（4 用例，既有用例全保留）：缺 message／data 的不完整信封（code 200 也拒绝）；完整信封类型边界（data 为 null 放行、message 非字符串拒绝、多余字段不拒绝、数组拒绝）；`ensureBizSuccess` 对不完整信封默认提示；完整失败信封回归（仍带后端 code 与 message）。

**闸证据**：`pnpm tsc` exit=0；eslint 2 文件 0 问题；prettier 全过；相关 jest 34/34；全量 jest **131/131（12 套）**＝上轮 127＋边界 4；`pnpm build` exit=0。日志 `plans/.verify/finance-batch1-contract-pipeline/fm-b1g-*.log`。
