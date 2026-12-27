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

- 页面验证 5 条（AI 2／手测 3）随合并并行走 `/verify`（§11 清单）。
- R8/R9 两处偏离登记供审查确认；ChatGPT 第三轮复核意见若触及本批产物，另开返修小批（Q1 口径）。
- 本批产物未被消费，批次2 调研须先复核契约形状与 §10 衔接面（mockApi 部分退役等）。
