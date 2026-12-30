# FinanceMock P-03 会计期间管理独立调查报告（M4：GLM-5.4）

> 调查类型：只读调查，不进入代码实施
> 统一代码基线：`b438d6d72d22d13c82825ca3a69ebf4499132e83`
> 调查日期：2026-12-30
> 结论分类：**已验证**＝有代码、测试或文档证据；**推测**＝按代码路径推断，未运行复现；**待验证**＝缺少信息或环境无法确认

## 1. 模型及运行环境信息

| 项 | 内容 |
|---|---|
| 模型名称 | GLM-5.4 |
| 模型路由标识 | `ARK/glm-5-4-261123`（会话内可见；路由标识前的网关命名空间不写入公开内容） |
| 版本信息 | 待验证：路由标识中的 `261123` 是否为版本日期无法确认 |
| 推理配置及档位 | 未显式设置，使用会话默认档位 |
| 是否使用默认推理配置 | 是 |
| 实际上游供应商 | 待验证：模型路由标识不等于上游供应商，不从标识前缀推断 |
| 实际计费主体及计费渠道 | 待验证：会话内无法确认 |
| 运行环境 | Node v22.23.1、pnpm 10.32.1、Git 2.47.3；单测在 `apps/web` 目录下经 `pnpm exec jest` 执行 |

## 2. worktree 初始化记录

本报告分两个阶段完成。调查阶段在主工作树只读进行，当时主工作树的 `HEAD` 与统一基线全等，且没有已跟踪文件的改动，因此调查证据绑定的是基线提交，与读取时所在的工作目录无关。专属 worktree 在报告落盘阶段创建，记录如下。

| 项 | 值 |
|---|---|
| worktree 目录 | `/home/syn/projects/finemock-bench-m4-glm54` |
| 分支 | `feat/bench-m4-glm54` |
| 基线核验 | worktree 的 `HEAD` 为 `b438d6d72d22d13c82825ca3a69ebf4499132e83`，与统一基线全等 |
| 创建时间 | `2026-12-30 17:55:21（UTC+8）` |
| 创建前检查 | 远端为本仓库；基线提交存在；主工作树没有已跟踪文件的改动；目标目录与分支在创建前均不存在 |

Git worktree 与主工作树共享对象库和部分仓库级配置，不是完全独立的仓库。调查与落盘过程中没有操作其他模型的 worktree、分支或报告。

## 3. 调查范围与方法

范围：P-03 会计期间管理的页面组件与交互、接口及调用链、数据模型与种子数据、状态与状态转换、启用规则、唯一启用期间约束、账套与期间的关联、筛选与异常处理、测试覆盖，以及现有实现与需求的差异。

方法：

1. 通读 P-03 页面与服务层源码，并沿调用方反查：账套参数页、工作台、凭证服务、存储层。
2. 对照在库文档，路径如下。
3. 运行现有单测，取得现状证据。
4. 不修改任何代码、测试或数据；需要改码才能验证的判断标为「推测」。
5. 不读取其他模型的调查报告、分支或 PR。

| 文档 | 路径 |
|---|---|
| 产品路线图 | `docs/product/FINANCEMOCK_PRODUCT_ROADMAP_v1.0.md` |
| 流程方案 | `docs/zcode-output/proposals/20261222_FINANCE_PROCESS_PLAN_SPEC_v1.md` |
| D1 页面映射 v2 | `docs/zcode-output/reports/20261224_FINANCE_D1_PAGE_MAPPING_REPORT_v2.md` |
| D3 交付报告 | `docs/zcode-output/reports/20261224_FINANCE_D3_DELIVERY_REPORT_v1.md` |
| PR #17 定向修复报告 | `docs/zcode-output/reports/20261224_D3_PR17_TARGETED_FIX_REPORT_v1.md` |

不在范围：结账、反结账、年结，属于期末处理域；其他页面自身功能的完整审查。

## 4. 项目结构和核心调用链

```text
config/routes.ts:4   /op4/settings/periods → FinanceMock/Settings/Periods/index.tsx（PeriodsPage）
│
├─ 列表  Periods/index.tsx:29   listPeriods()        services/periodApi.ts:61
│         └─ loadPeriods()                             services/periodApi.ts:16
│              └─ finMockLoad('finMock.periods')       services/storage.ts:33
│                   └─ 缺失或 JSON 损坏时回种子         constants/seedSettings.ts:35-42
│         └─ 页面按状态过滤                             Periods/index.tsx:32-34
│
└─ 启用  Periods/index.tsx:49   enablePeriod(id)     services/periodApi.ts:67
          └─ applyEnabledPeriod(id)                    services/periodApi.ts:34
               ├─ 写 'finMock.periods'：目标期间＝已启用，其余已启用期间→未启用
               └─ 写 'finMock.book'：enabledPeriod＝目标期间

关联调用方
├─ 账套参数页  Settings/Book/index.tsx:35、153-161 → listPeriods / loadPeriods
│              services/bookApi.ts:25  updateBook → applyEnabledPeriod（bookApi.ts:35）
├─ 工作台      Workbench/index.tsx:135-137、146 → currentEnabledPeriod / loadPeriods
└─ 数据管理    Workbench/index.tsx:165、171、278 → finMockReset / finMockExport / finMockImport
```

依赖方向：`bookApi.ts` 依赖 `periodApi.ts`。`periodApi.ts` 为避免循环依赖，直接读取账套的存储键（`services/periodApi.ts:24-27`）。

## 5. 已实现功能清单

| 功能 | 证据 | 结论 |
|---|---|---|
| 期间列表：期间、状态两列，按期间倒序，不分页 | `Periods/index.tsx:122-145`、`periodApi.ts:61-64` | 已验证 |
| 三态标签：未启用、已启用、已结账 | `types.ts:89`、`constants/index.ts:60-74` | 已验证 |
| 按状态筛选，含查询与重置 | `Periods/index.tsx:95-119` | 已验证 |
| 启用期间：只有未启用的行显示按钮，二次确认后调用接口 | `Periods/index.tsx:58-83`、`components/listActions.tsx:39` | 已验证 |
| 启用校验：期间须存在且为未启用 | `periodApi.ts:67-79` | 已验证 |
| 唯一启用期间：启用新期间时，原启用期间自动回到未启用 | `periodApi.ts:34-42` | 已验证，有单测 |
| 账套启用期间同步 | `periodApi.ts:43-46` | 已验证，有单测 |
| 账套参数页修改启用期间即切换启用期间：未启用期间隐式启用，已结账期间被拒 | `bookApi.ts:25-36` | 已验证，有单测 |
| 工作台的「当前期间」以账套启用期间为准 | `periodApi.ts:50-58`、`Workbench/index.tsx:135-137` | 已验证 |
| 演示数据重置、备份导出与导入覆盖期间数据 | `storage.ts:58-104`、`Workbench/index.tsx:165、171、278` | 已验证 |
| 页面提示：期间由年结生成，结账与反结账属于期末处理域 | `Periods/index.tsx:15-18、87-92` | 已验证 |

表中未写目录的文件，页面文件位于 `apps/web/src/pages/FinanceMock/Settings/Periods/`，服务与类型文件位于 `apps/web/src/pages/FinanceMock/services/`，常量与种子位于 `apps/web/src/pages/FinanceMock/constants/`。

## 6. 需求覆盖情况

| 需求来源 | 需求点 | 实现情况 |
|---|---|---|
| 路线图 §6.6 批次 4 验收（L397） | 会计期间状态可展示 | 已覆盖 |
| 路线图 §6.6 批次 4 验收（L396） | 页面可浏览、查询 | 部分覆盖：只有状态筛选，没有年度或关键字筛选 |
| 路线图 §6.6 批次 4 验收（L396） | 查看详情，模拟新增与编辑 | 未覆盖：P-03 没有新增、编辑和详情 |
| 流程方案 §3.1（L200） | 期间包含年度或月度、开始日期、结束日期、状态 | 部分覆盖：只有 `YYYY-MM` 和状态，没有起止日期 |
| 流程方案 §3.1 基础设置流程（L188） | 建立会计期间 | 未覆盖：没有建立入口，期间只能来自种子数据 |
| 流程方案数据模型（L428） | 凭证引用会计期间 | 部分覆盖：凭证有期间字段，但不受期间状态约束，见 I-1 |
| 路线图 §3.1（L173-176） | 年结生成下一年度 12 个会计期间 | 不在 P-03 范围，归期末处理域，且列为暂不演示 |
| PR #17 定向修复报告 F-01 | 唯一启用期间与账套一致 | 已覆盖 |

补充：路线图页面清单（L72）和 D1 页面映射（L73）仍把 P-03 标为「待建设」，与 D3 已交付的内容不一致，见 I-7。

## 7. 发现的问题及优先级

优先级口径：P1 为影响核心流程的业务规则缺口；P2 为异常路径或数据一致性风险；P3 为规范、提示或文档问题。

| 编号 | 优先级 | 问题 | 证据 | 结论分类 | 影响 |
|---|---|---|---|---|---|
| I-1 | P1 | 凭证不跟随也不校验启用期间 | `VoucherFormModal.tsx:76、195-201`；`voucherApi.ts:104、119`；`Vouchers/index.tsx:232` | 已验证（代码），未运行复现 | 可以在已结账或不存在的期间制单；启用新期间后，新建凭证与凭证列表仍默认 2026-12；启用期间对制单没有约束力 |
| I-2 | P2 | 备份导入不校验数据形状，也不校验账套与期间的一致性 | `storage.ts:94-103`；`periodApi.ts:53-57、62` | 推测 | 期间数据不是数组时列表接口抛错；账套启用期间与期间状态不一致时，工作台显示的当前期间与账套不一致 |
| I-3 | P2 | 页面请求没有异常捕获 | `Periods/index.tsx:26-42、48-56` | 已验证（代码） | 出错时列表静默为空且没有提示；当前只有 I-2 能触发，接入真实 HTTP 层后影响会放大 |
| I-4 | P3 | 启用成功判定直接比较 `code === 200` | `Periods/index.tsx:50`；约定见 `mockApi.ts:24` | 已验证 | 违反统一成功判定的约定；成功码集合扩展时会漏判 |
| I-5 | P3 | 账套参数页切换启用期间时没有副作用提示 | `Book/index.tsx:74-79、153-161`；对照 `Periods/index.tsx:69` | 已验证 | 用户在账套参数页修改期间时，不知道原期间会被停用 |
| I-6 | P3 | 自动停用的期间回到「未启用」，与从未启用的期间无法区分 | `types.ts:89`；`periodApi.ts:39` | 已验证，属既定演示口径 | 状态信息丢失，无法从界面上判断某个期间是否启用过 |
| I-7 | P3 | 文档状态与验收口径没有同步 | 路线图 L72、L396-397；D1 页面映射 v2 L73 | 已验证 | 需求覆盖统计失真；新增、编辑、详情是否属于 P-03 没有结论 |
| I-8 | P3 | 种子版本只在重置时写入、导入时检查是否存在，加载时不比对 | `storage.ts:67、94`；`constants/index.ts:15-16` | 已验证 | 种子结构演进后旧数据不会自动重灌；这是存储层的共性问题，不限于期间 |
| I-9 | P3 | 种子数据只到 2027-03，之后没有可用期间，也没有生成入口 | `seedSettings.ts:34-42` | 已验证 | 演示启用到 2027-03 后只能重置数据 |

## 8. 业务规则与边界分析

状态机（`types.ts:89`）：

```text
未启用 ──启用，页面动作──▶ 已启用
已启用 ──其他期间被启用时自动──▶ 未启用
已启用 ──结账──▶ 已结账（期末处理域，未实现）
```

规则清单：

1. 只有未启用的期间可以启用。期间不存在、已启用或已结账时返回业务失败（`periodApi.ts:70-76`）。
2. 全程至多一个已启用期间。启用目标期间时，其余已启用期间回到未启用，已结账期间不变（`periodApi.ts:35-41`）。
3. 账套启用期间与已启用期间同步写入（`periodApi.ts:43-46`）。
4. 账套参数页选择不同期间时执行同一套切换。期间须存在且未结账；选择未启用的期间即隐式启用（`bookApi.ts:27-36`）。
5. 当前期间以账套启用期间为准，且该期间须为已启用。不满足时回退到任一已启用期间，再回退到默认期间 `2026-12`（`periodApi.ts:50-58`、`constants/index.ts:18-19`）。

边界与演示假设：

- **可以反向再启用。** 被自动停用的期间可以再次启用，当前期间因此可以回退。这是 PR #17 定向修复报告登记的 F-01 设计语义，不是缺陷。
- **停用不影响凭证。** 原期间内已有的凭证保持不变（`periodApi.ts:11-12`）。停用时既不检查该期间是否还有未审核或未过账的凭证，也没有提示。
- **凭证与期间没有一致性校验。** 凭证的期间和凭证日期分别保存，既不校验凭证日期是否落在期间内，也不校验期间是否存在或已结账（`voucherApi.ts:104-105、119-120`）。
- **没有已启用期间时。** 工作台统计回退到默认期间，可能显示一个不在期间列表中的期间（`periodApi.ts:57`、`Workbench/index.tsx:183`）。
- **并发。** 多个页签同时写入时以后写入者为准，是存储层登记的已知限制（`storage.ts:6`）。
- **写入时机。** 启用接口在返回前同步完成存储写入（`periodApi.ts:77`），连续快速点击不会破坏唯一启用约束；但页面在请求期间不禁用按钮。

## 9. 测试覆盖情况

已运行 `cd apps/web && pnpm exec jest src/pages/FinanceMock/__tests__/settingsApi.test.ts`，21 条全部通过，其中与期间相关的 7 条：

| 用例 | 位置（`settingsApi.test.ts`） |
|---|---|
| 种子期间：两个月已结账、当月已启用、下年一季度未启用 | L34 |
| 仅未启用期间可启用；已启用或已结账返回业务失败 | L44 |
| F-01：启用新期间自动停用原期间，全程仅一个已启用，账套启用期间跟随 | L56 |
| F-01：连续切换期间保持单已启用不变量 | L68 |
| 启用期间必须是已存在且未结账的期间；其余参数可更新 | L90 |
| F-01：账套改启用期间即启用切换 | L102 |
| `bookApi.updateBook` 与 `periodApi` 联动后可回读 | L299 |

未覆盖：

- `currentEnabledPeriod()` 的两个回退分支（`periodApi.ts:53-57`）。
- 对已被自动停用的期间再次启用。PR #17 定向修复报告称该路径已由连续切换用例覆盖，但 L68 的用例只依次启用 2027-01、2027-02、2027-03，没有再次启用已停用的 2026-12。
- 非法的存储数据形状，以及账套与期间不一致的导入数据。
- 页面组件：状态筛选、二次确认、错误提示、空列表都没有自动化测试，测试目录中没有 P-03 的页面测试。
- 接口契约：`contract/finance-openapi.json` 没有期间端点，`contract.test.ts` 只覆盖凭证域（L67-146）。
- 浏览器实测：D3 交付报告（L120）登记，期间启用的页面级验证尚未执行。

## 10. 改进建议及实施优先级

以下为建议，本次调查不实施。

| 优先级 | 建议 | 对应问题 | 归属 |
|---|---|---|---|
| 高 | 先做专项调查，确定凭证的期间默认值与期间校验应落在凭证域还是期间域。结论明确后，让凭证表单与列表的默认期间取当前启用期间，并在保存凭证时校验期间存在且未结账 | I-1 | 跨域，归属待定 |
| 中 | 导入备份时对期间与账套数据做最小的形状和一致性校验；页面请求补充异常捕获与错误提示 | I-2、I-3 | 存储层与 P-03 页面 |
| 中 | 补充 P-03 页面组件测试，以及当前期间回退分支、再次启用已停用期间的接口测试 | 第 9 节 | 测试 |
| 低 | 启用成功判定改用统一函数；账套参数页的期间下拉补充「会切换启用期间」的提示 | I-4、I-5 | P-03 与 P-02 页面 |
| 低 | 更新路线图与 D1 页面映射中 P-03 的状态，并对新增、编辑、详情是否属于 P-03 作出结论 | I-7 | 文档 |
| 低 | 评估是否提供生成下一年度期间的演示入口或延长种子数据，避免演示中断 | I-9 | 演示数据或期末处理域，不是 P-03 页面必须实现的项 |
| 低 | 加载时比对种子版本 | I-8 | 存储层，建议另立任务 |

不建议在 P-03 中加入结账、反结账或年结，这些属于期末处理域。

## 11. 已验证、推测、待验证事项

**已验证**

- 第 5 节的全部功能。
- I-1、I-3 至 I-9 所依据的代码与文档事实。
- 现有单测 21 条通过，其中期间相关 7 条。
- P-03 没有接口契约，也没有页面组件测试。

**推测**

- I-2：导入形状异常的备份后的实际表现。
- I-3 的实际影响范围，即当前模拟实现下只有 I-2 能触发异常。
- I-1 的用户可见后果，依据代码推断，没有在浏览器中操作确认。

**待验证**

- 页面在浏览器中的实际交互：筛选、二次确认、标签显示。
- 多个页签并发写入的实际表现。
- 模型的上游供应商、版本与计费信息。

## 12. Token、费用和运行效率记录

| 项 | 值 |
|---|---|
| 会话创建时间 | 未获取 |
| 调查开始时间 | 未精确获取 |
| 调查结束时间（代码与文档调查） | 2026-12-30 17:19:41（UTC+8） |
| 输入 Token、输出 Token、缓存 Token | 未获取 |
| 实际费用或估算费用 | 未获取 |
| 工具调用次数（调查阶段） | 32 次，会话内自计 |
| 限流、重试、排队、超时 | 调查阶段均未遇到 |
| 人工干预 | 异常处置 0 次；用户确认调查方案 1 次，属流程内步骤 |
| 报告落盘、推送与建 PR 阶段的运行数据 | 未在报告内统计 |

## 13. 关键原始证据

以下片段摘自统一基线。

**E1 启用切换核心**（`apps/web/src/pages/FinanceMock/services/periodApi.ts:34-47`）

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

**E2 当前期间口径**（同文件 L50-58）

```ts
export function currentEnabledPeriod(): string {
  const bookPeriod = loadBookRaw().enabledPeriod;
  const list = loadPeriods();
  const hit = list.find((p) => p.id === bookPeriod && p.status === 'ENABLED');
  if (hit) {
    return hit.yearMonth;
  }
  return list.find((p) => p.status === 'ENABLED')?.yearMonth ?? DEFAULT_PERIOD;
}
```

**E3 列表与启用接口**（同文件 L61-79）

```ts
export async function listPeriods(): Promise<ApiRes<MockPeriod[]>> {
  const list = [...loadPeriods()].sort((a, b) => b.id.localeCompare(a.id));
  return withDelay(list);
}

/** 启用期间（仅未启用期间可启用；已启用/已结账返回业务失败信封） */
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

**E4 账套侧切换**（`apps/web/src/pages/FinanceMock/services/bookApi.ts:25-40`）

```ts
export async function updateBook(input: BookInput): Promise<ApiRes<MockBook>> {
  const original = loadBook();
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
  const updated: MockBook = { ...loadBook(), ...input, updatedAt: nowString() };
  finMockSave(FIN_MOCK_KEYS.book, updated);
  return withDelay(updated);
}
```

**E5 页面加载与启用处理**（`apps/web/src/pages/FinanceMock/Settings/Periods/index.tsx:26-56`）

```tsx
  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPeriods();
      if (isBizSuccess(res)) {
        let list = res.data;
        if (appliedFilter.status) {
          list = list.filter((p) => p.status === appliedFilter.status);
        }
        setRows(list);
      } else {
        message.error(res.message || '加载期间列表失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const handleEnable = async (row: MockPeriod) => {
    const res = await enablePeriod(row.id);
    if (res.code === 200) {
      message.success(`期间 ${row.yearMonth} 已启用`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };
```

**E6 存储读取与备份导入**（`apps/web/src/pages/FinanceMock/services/storage.ts:33-47、94-104`）

```ts
export function finMockLoad<T>(key: string, seed: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      const value = seed();
      finMockSave(key, value);
      return value;
    }
    return JSON.parse(raw) as T;
  } catch {
    const value = seed();
    finMockSave(key, value);
    return value;
  }
}
```

```ts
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
```

**E7 凭证期间赋值**（`apps/web/src/pages/FinanceMock/services/voucherApi.ts:102-105、117-120`）

```ts
    const updated: MockVoucher = {
      ...original,
      period: input.period || DEFAULT_PERIOD,
      voucherDate: input.voucherDate,
```

```ts
  const created: MockVoucher = {
    id: String(seq),
    voucherNo: formatVoucherNo(seq),
    period: input.period || DEFAULT_PERIOD,
```

**E8 凭证表单的期间默认值与期间选择器**（`apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx:74-80、195-201`）

```tsx
    return {
      period: dayjs(`${DEFAULT_PERIOD}-01`),
      voucherDate: dayjs(),
      summary: '',
      entries: emptyDraftRows(),
    };
```

```tsx
      <ProFormDatePicker
        name="period"
        label="会计期间"
        width="sm"
        fieldProps={{ picker: 'month' }}
        rules={[{ required: true, message: '请选择会计期间' }]}
      />
```

**E9 种子期间**（`apps/web/src/pages/FinanceMock/constants/seedSettings.ts:34-42`）

```ts
  /** 会计期间：两个月已结账、当月已启用（与凭证种子期间一致）、下年一季度未启用 */
  periods: [
    { id: '2026-10', yearMonth: '2026-10', status: 'CLOSED' },
    { id: '2026-11', yearMonth: '2026-11', status: 'CLOSED' },
    { id: '2026-12', yearMonth: '2026-12', status: 'ENABLED' },
    { id: '2027-01', yearMonth: '2027-01', status: 'NOT_STARTED' },
    { id: '2027-02', yearMonth: '2027-02', status: 'NOT_STARTED' },
    { id: '2027-03', yearMonth: '2027-03', status: 'NOT_STARTED' },
  ] as MockPeriod[],
```

**E10 期间类型**（`apps/web/src/pages/FinanceMock/services/types.ts:89-96`）

```ts
export type MockPeriodStatus = 'NOT_STARTED' | 'ENABLED' | 'CLOSED';

/** 会计期间（id＝YYYY-MM，与 yearMonth 同值） */
export interface MockPeriod {
  id: string;
  yearMonth: string;
  status: MockPeriodStatus;
}
```

**E11 账套参数页的期间下拉**（`apps/web/src/pages/FinanceMock/Settings/Book/index.tsx:153-161`）

```tsx
        <ProFormSelect
          name="enabledPeriod"
          label="启用期间"
          options={loadPeriods()
            .filter((p) => p.status !== 'CLOSED')
            .map((p) => ({ value: p.id, label: p.yearMonth }))}
          rules={[{ required: true, message: '请选择启用期间' }]}
          extra="仅未结账期间可选"
        />
```

**E12 工作台取当前期间与导入备份**（`apps/web/src/pages/FinanceMock/Workbench/index.tsx:135-137、273-278`）

```tsx
      const enabledPeriod = currentEnabledPeriod();
      const periods = loadPeriods();
      setPeriod(periods.find((p) => p.yearMonth === enabledPeriod));
```

```tsx
            beforeUpload={(file) => {
              file
                .text()
                .then((text) => {
                  try {
                    finMockImport(text);
```

**E13 单测运行结果**

```text
PASS src/pages/FinanceMock/__tests__/settingsApi.test.ts (7.806 s)
Test Suites: 1 passed, 1 total
Tests:       21 passed, 21 total
Time:        8.134 s
```

**E14 接口契约中的期间字段**

对 `apps/web/src/pages/FinanceMock/contract/finance-openapi.json` 执行 `grep -n -i "period"`，共 5 处命中，位于 L31、L327、L341、L369、L371，全部属于凭证数据结构；没有期间的接口路径。

**E15 需求文档原文**

- 路线图 L72：`| 基础设置 | P-03 | 会计期间 | F-2-02 | P1 | 待建设 |`
- 路线图 L175：业务含生成下一年度 12 个会计期间及结转年初余额。
- 路线图 L176：正式一期需求保留；Mock 首期不排入演示，列为 C 类暂不演示项。
- 路线图 L396：页面可浏览、查询、查看详情、模拟新增/编辑；
- 路线图 L397：会计期间状态可展示；
- 流程方案 L188：`→ 建立会计期间`
- 流程方案 L200：会计期间：年度/月度、开始日期、结束日期、状态（未启用/已启用/已结账）。

## 14. 最终调查结论

P-03 已交付一个可用且内部一致的最小实现：期间列表、状态展示与筛选、启用动作，以及「全程只有一个启用期间，且与账套启用期间一致」这条核心规则，并有接口层单测保护。它满足路线图批次 4 验收中「会计期间状态可展示」的要求。

主要缺口有三类：

1. 启用期间没有延伸到凭证侧。凭证可以在任意期间制单，这是影响最大的业务规则缺口，归属需要先确定。
2. 异常路径薄弱。导入数据不校验，页面不捕获请求异常。
3. 测试与文档没有跟上。没有接口契约、页面测试和浏览器验证，路线图与 D1 页面映射的状态也没有更新。

结账、反结账、年结不应纳入 P-03。当前范围内最有价值的后续调查是「凭证操作应如何受启用期间约束」这一跨域问题的专项调查。
