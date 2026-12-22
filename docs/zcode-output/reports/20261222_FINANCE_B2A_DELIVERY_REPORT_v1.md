> **公开脱敏归档版**：本文件由内部原始文档经确定性脱敏改写生成（2026-12-22 归档批次）。原文中的内部仓库名、内部 Git 服务地址、内部环境标识、真实公司名、内部邮箱与本地路径已替换为中性指代；原始原件与完整内部台账留存本地，不在本仓库。除脱敏替换与本头注外，正文按原文保留，版本、状态与审批信息以原头注为准（未经确认的方案均为草案，未标 APPROVED）。
> 脱敏替换口径与本批次归档总说明见 `reports/20261222_FINANCE_ARCHIVE_REPORT_v1.md`。

# FinanceMock B2-2A 剩余验收与最终交付报告

- 日期：2026-12-22（开发机）
- 仓库：`本仓库`，分支 `feature/b2-project-shell`
- 范围：B2-2A 六项（真实浏览器验证、Node 版本与 README、README 许可证说明、敏感扫描误报记录、开发依赖许可证、最终重新验收）
- 边界执行：**未 push、未建 PR、未动 GitHub main、未改 内部项目、未改共享前缀 16 文件、未加 LICENSE、未修 V4、未改 D2 架构**
- **2026-12-22 收尾回填：发布授权后已推送并经 PR #1 合入 main（合并提交 `32a70091`），详见文末「十二之后：合并收尾回填」**

## 0. 结论速览

| 项 | 结果 |
|---|---|
| B2-2A 六项 | **全部完成** |
| 最终重新验收 9 步 | **全过**（install／tsc／Jest 38/38／build／dev／真实浏览器／产物扫描／全历史扫描／许可证报告） |
| 真实浏览器 9 个验证点 | **全过**（调试 Chrome 154 实测最终产物；jsdom 冒烟未计入） |
| Node 26 | **未验证**（本机无 26，按边界不升级环境；不声明兼容） |
| 敏感扫描 | 三个 lockfile 误报已逐条登记精确排除范围；最终 HEAD 三项扫描零未登记命中 |
| 许可证 | 生产闭包与实际进产物的包全宽松；开发依赖 7 个关注包全部不进 dist |
| 本轮新增 | 2 笔提交：README 修订、一处小修（「退出登录」按钮未渲染，真实浏览器发现） |
| B2-2 整体验收 | **B2-2A 通过；B2-2 整体尚不能宣布最终通过**（见第十一节：差 V4、写操作实测、发布前置三件） |

---

## 一、起始及最终 Git SHA

| | SHA | 说明 |
|---|---|---|
| 起始 | `a5ebec9d8e863fc41ff09724ae251bdb06b26996` | 任务书给定；工作区干净 |
| 本轮提交 1 | `a674ea9a587aef6ca7f7bf5e3fce037033608196` | fix：布局头部「退出登录」按钮改用 `actionsRender` |
| 本轮提交 2 | `814f560e…` | docs：README 修订 |
| **最终** | `814f560e…` | 工作区干净 |

- 全历史共 6 个提交：`69e4f3d4`（Initial commit）→ `6af79c24`（快照）→ `6879ae69`（壳）→ `a5ebec9d`（subtree 合并）→ `a674ea9a` → `814f560e`。
- 分支无 upstream，领先 `origin/main` 5 个提交，**未推送**。远端未动：`origin/main` = `69e4f3d4`、`origin/sync/finance-mock` = `6af79c24`。
- 共享前缀核对：`HEAD:apps/web/src/pages/FinanceMock` 树哈希 `06f7b39e396b68decd8813ef30e9944fcb7795d8` ＝ 快照提交 `6af79c24` 的根树，16 个文件 blob 一致，本轮零改动。
- 仓库根无 `LICENSE` 文件。内部项目 工作树本轮只做过只读查询，结束时仍是干净 main `a80ee2fe`。

## 二、本轮修改文件清单

仓库内（2 个文件，12 行新增／6 行删除）：

| 文件 | 提交 | 改动 |
|---|---|---|
| `apps/web/src/app.tsx` | `a674ea9a` | 运行时布局配置里的 `rightContentRender` 改为 `actionsRender`，附两行注释说明原因（+3/−1） |
| `README.md` | `814f560e` | 「环境要求」表改为 要求／实际验证版本 两列并写清 Node 口径；「常用命令」末尾补一段静态部署回退说明；「许可证」一节改为待授权状态（+9/−5） |

未改动：`package.json`、`apps/web/package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`config/*`、共享前缀 16 文件、宿主契约 3 文件。

仓库外交付物（证据目录 `（本地台账目录）/`，不入库）：

| 路径 | 内容 |
|---|---|
| `scripts/fm-scan.py` | 敏感扫描脚本（规则集固定、误报登记结构化） |
| `scripts/fm-license-graph.cjs` | 解析 lockfile 求生产／开发闭包与反向依赖链 |
| `scripts/fm-stats-packages.py` | 从 webpack stats 判定哪些包进了产物 |
| `scripts/fm-license-summary.py` | 许可证三层口径汇总 |
| `scripts/fm-static-spa.cjs` | 验证用最小静态服务器（带 SPA 回退） |
| `scripts/node-matrix-b22a.sh` | 一次性克隆里的 Node 版本矩阵 |
| `scripts/build-report.py` | 用证据 JSON 填充本报告附录表 |
| `b2-2a/` | 本轮全部日志、扫描结果 JSON、误报登记、许可证报告、产物哈希、webpack stats |

### 需要你裁决的一处：本轮多做了一笔小修

任务书允许「在当前功能分支继续提交小型修订」，没有点名修缺陷。真实浏览器首轮验证发现「退出登录」按钮根本没渲染，属于本轮要验的登录状态流程里的实际缺陷，且改动只有一行属性名，我判断为小型修订并**单独成一笔提交**，方便你保留或回退。若不认可，执行 `git revert a674ea9a`（或丢弃该提交）即可，其余结论不受影响（README 不依赖它）。

- 现象：`app.tsx` 的 `rightContentRender` 返回了「退出登录」按钮，真实页面头部只有标题，按钮不存在，用户无法从界面退出。
- 根因：Umi 的 layout 运行时把 `rightContentRender` 传给 ProLayout，但本仓库锁定的 `@ant-design/pro-components@3.1.15-2`（fork 版）**整个布局包里没有 `rightContentRender` 这个属性**（JS 与类型声明都是零引用），头部动作区只认 `actionsRender`／`avatarProps`。umi 自己的类型里有这个属性名，所以 `tsc` 查不出来；jsdom 冒烟也没断言这个按钮。
- 修法：改成 `actionsRender`，与内部项目 宿主在同版本 fork 下的写法一致。
- 验证：最终产物真实浏览器中按钮渲染在头部右侧（88×32），点击后回到登录页、会话键清除。

## 三、真实浏览器验证结果

**环境**：调试 Chrome 154.0.8037.58（Windows `内网地址`）经 开发机的 ssh 隧道 `127.0.0.1:9223` 接入，chrome-devtools MCP 驱动，窗口 1920×919。任务开始时隧道在但对端 Chrome 未起（`/json/version` 空响应），10:44 起可连。

**被测对象**：

1. 最终产物：最终 HEAD 干净构建的 `apps/web/dist`（20 个文件，哈希见 `b2-2a/dist-hashes-final.txt`），经带 SPA 回退的静态服务挂在 `http://内网地址:8124`（10:54–10:58 实测）。
2. 开发服务器：`pnpm dev` 默认配置，`http://内网地址:8000`（10:59 实测）。

**过程**：首轮（10:44–10:52）在上一轮构建的旧产物上跑 9 项，发现「退出登录」按钮缺失（其余 8 项过）；修复并重建后，在最终产物上重跑：会话 A 覆盖 1–7 与 9，会话 B 覆盖 8（退出登录与未登录守卫）。最终产物与旧产物只有主包 `umi.*.js` 与 `index.html` 不同，其余 18 个文件逐字节相同。

**最终产物结果（9/9 通过）**：

| # | 验证点 | 结果 | 实测证据 |
|---|---|---|---|
| 1 | 未登录访问受保护路由 | 通过 | 先清空 8124 源的 localStorage，再直开 `/op4/workbench` → 被重定向到 `/user/login`；渲染「ERP Finance Mock（演示登录）」卡片、用户名默认 `demo`、按钮「进入演示」；无布局；localStorage 只写入种子键 `finMock.vouchers`、`finMock.__seq`，无 `fm.demo.session` |
| 2 | Mock 登录 | 通过 | 点「进入演示」→ `/op4/workbench`，`fm.demo.session` = `demo` |
| 3 | 登录成功进入财务工作台 | 通过 | 标题「财务工作台 - ERP Finance Mock」；侧边菜单 财务管理 → 财务工作台／凭证管理；头部「ERP Finance Mock」＋右上「退出登录」 |
| 4 | 工作台种子数据渲染 | 通过 | 凭证总数 5 张／待审核 2 张／已过账 2 张／2026-12 借贷发生额 125,100.00 元；待审核凭证 2 行（记-0002、记-0001）；本地 5 张凭证：草稿 2／已审核 1／已过账 2；卡片「待审核凭证」「演示数据管理」「期末检查提醒」齐全 |
| 5 | 进入凭证管理 | 通过 | 点菜单（客户端路由，无整页加载）→ `/op4/vouchers`，标题「凭证管理 - ERP Finance Mock」 |
| 6 | 凭证列表渲染 | 通过 | 查询区：期间 `2026-12`／状态／摘要／查询／重置；工具栏：凭证列表／新建凭证／导出 Excel；9 列 5 行；状态 已过账 2／已审核 1／草稿 2；行操作按状态显隐（红冲·查看／过账·查看／编辑·审核·删除·查看）；分页「第 1-5 条/总共 5 条」 |
| 7 | 未知路由 404 | 通过 | 应用内切到 `/no-such-page` → 404 页；整页加载 `/no-such-page`（托管回退到 `index.html`）→ 同样是 404：「404」「抱歉，您访问的页面不存在。」按钮「返回财务工作台」，无布局 |
| 8 | 登录状态和刷新 | 通过 | 带会话强刷 `/op4/workbench` → 留在工作台、统计与行数不变；带会话深链接 `/op4/vouchers` → 列表 5 行；404 页点「返回财务工作台」→ 工作台；点「退出登录」→ `/user/login`、会话键清除、演示数据保留（5 张）；未登录时应用内切 `/op4/vouchers` → 守卫挡回登录页；未登录深链接 `/op4/vouchers` → 挡回登录页；未登录刷新 `/user/login` → 停留在登录页 |
| 9 | Network | 通过 | 会话 A 58 个请求、会话 B 47 个请求（均含跨最近 3 次导航的保留记录，覆盖会话全部步骤）：全部指向 `http://内网地址:8124/…`，另有 3 个内联 `data:image/png;base64` URI（不产生网络请求）；**`/api/` 请求 0 个；站外请求 0 个**。服务端日志两轮合计 196 个请求（全 GET，0 个含 `/api/`；文档类请求只有 `/op4/workbench` 7、`/op4/vouchers` 2、`/no-such-page` 2、`/user/login` 3） |

**开发服务器**：`/op4/workbench` 未登录加载 → 登录页正常；14 个请求全部同源（`umi.js`、MFSU `mf-va_remoteEntry.js`、各 chunk），0 个 `/api/`、0 个站外；控制台 `[webpack] connected.`（HMR 连本机）。

**控制台**：无 JS 运行时错误。只有两类非功能性信息：`/favicon.ico` 404、Chrome DevTools 的「输入框缺 `autocomplete` 属性」提示。

**观察项（不阻塞验收，未处理）**：

| 编号 | 现象 | 影响 |
|---|---|---|
| O-1 | 客户端重定向后文档标题不更新：未登录直开 `/op4/workbench` 被重定向到登录页后，标签页标题仍是「财务工作台 - ERP Finance Mock」；应用内切到未知路由时标题停留在上一页。整页加载时正常 | 纯观感 |
| O-2 | 产物没有 favicon，浏览器自动请求 `/favicon.ico` 得 404（两轮服务端日志 7 次） | 控制台多一条 404，无功能影响 |
| O-3 | 登录用户名框与凭证查询区输入框缺 `autocomplete` 属性 | 浏览器无障碍建议 |
| O-4 | 构建跨目录不可逐字节复现：同一 HEAD、同一 lockfile 在 `/tmp` 的一次性克隆里构建，20 个文件中 4 个（`738.*`、`preload_helper.*`、`umi.*.js`、工作台页 chunk）与真实目录构建哈希不同；差异只在压缩后的变量命名与两个模块的先后顺序（17 个 chunk 的模块 id 集合、共 313 个 id 完全一致）。真实目录里，上一轮会话的构建与本轮最终构建之间，除受修复影响的主包外，其余文件哈希稳定 | 不影响功能；不影响本轮任何结论（webpack stats 取自克隆构建，模块集合与真实构建相同） |

**本轮没有做的浏览器操作**（如实记录）：审核／过账／红冲／导出 Excel／备份导出导入这五类写操作没有在独立仓的真实浏览器里执行（不在任务书 9 项之内）；V4 新建凭证没有复测。这些操作此前只由 2026-12-18 内部项目 宿主内的 `/verify` 覆盖，独立仓里由单测覆盖纯逻辑部分。

**收尾**：验证标签页已关闭；8124 源的演示 localStorage 已清空；临时静态服务与 dev 服务器已停（8000／8124 端口已释放，孤儿进程已按 PID 清理）。提醒：`内网地址:8000` 这个源在你的调试 Chrome 里存着 内部项目 的登录态等键（`token`、`userInfo` 等），本轮在该源只做了未登录的只读加载，没有登录演示、没有清理任何键。

## 四、Node 版本验证结果

在最终 HEAD 的一次性克隆（`/tmp/fm-b22a-clone`，用后已删）里按版本跑 install／tsc／jest／build，命令与真实仓库的最终验收一致：

| Node | pnpm | install --frozen-lockfile | tsc | Jest | build | 结论 |
|---|---|---|---|---|---|---|
| 26 | — | 未执行 | 未执行 | 未执行 | 未执行 | **未验证**。本机 fnm 只有 18.20.8／20.20.1／22.23.1，按边界不升级开发环境；不声明兼容 |
| 22.23.1 | 10.32.1 | exit 0 | 0 错误 | 4 套 38/38 | Compiled successfully（11.78s） | 受支持；README 的「实际验证版本」 |
| 20.20.1 | 10.32.1 | exit 0，带 `WARN Unsupported engine: wanted node >=22` | 0 错误 | 4 套 38/38 | Compiled successfully（13.60s） | 能跑通，**不列为受支持版本** |
| 18.20.8 | 10.32.1 | exit 0，带同上告警 | 0 错误 | 4 套 38/38 | Compiled successfully（14.62s） | 能跑通，**不列为受支持版本** |

- `package.json` 的 `engines.node` 保持 `>=22`（根与 `apps/web` 两处一致），未改。
- Node 26 的补验方法：装好 26 后在一次性克隆里执行 `bash （本地台账目录）/scripts/node-matrix-b22a.sh <克隆目录> <日志目录> v26.x.y`，四步全过再把 README 的「尚未验证」改掉。

## 五、README 修订情况

| 位置 | 修订前 | 修订后 |
|---|---|---|
| 环境要求 | 表头「已验证版本」；Node.js 一行写 `22.23.1`／「更低版本未验证」 | 表头改为「要求／实际验证版本」；Node.js：**最低 22**，实际验证 22.23.1；说明栏写清下限来自 `engines.node`，18、20 能跑通但不列为受支持版本，26 尚未验证、是下一步优先验证的版本、验证通过前不声明兼容 |
| 常用命令 | 只说明生产构建不带 mock 服务或后端 | 补一段：路由是 history 模式，部署成静态站点时托管方要把未命中的路径回退到 `index.html` |
| 许可证 | 「本仓库暂未附带许可证文件。许可证确定之前…默认保留所有权利」 | 改为明确的**待授权**状态：没有许可证文件、权利人尚未完成公开发布授权；「可以公开查看」不等于授权；许可证加入之前未授予任何复制、修改、分发或再利用的权限，全部权利保留 |

- README 全文没有「已采用 MIT」或任何具体许可证的表述（已检索）；未创建 `LICENSE`。
- 顺带补的「静态部署回退」一句来自本轮实测（不带回退的静态服务器对 `/user/login` 以外的地址直接返回 404），属于对现有「生产构建」说明的事实补充，没有引入新范围。

## 六、敏感信息扫描结果

### 6.1 方法

- 工具：自写脚本 `scripts/fm-scan.py`（Python 标准库）。本机没有 gitleaks／trufflehog 等工具，按边界不新增工具。
- 范围：整树（HEAD 每个文件）、全历史（全部引用可达的每个版本的每个文件＋每个提交的作者／提交者／提交说明）、构建产物（20 个文件，含二进制）。**`pnpm-lock.yaml` 与其他文件走同一套规则，没有任何文件级豁免。**
- 与既有「泄露闸」（同步方案 §7.2）的关系：四条原规则原样保留（C1、I1 的生产地址段、S1、P1），另按任务书 7 类补全为 12 条规则。
- 判定：命中必须逐条对上误报登记（`b2-2a/fm-scan-triage.json`）才算已归类；排除范围 = 规则 × 文件 × 依赖节点 × 字段 × 结构条件，同时成立才放行。有未登记命中时脚本退出码 2。

规则集：

| 规则 | 类别 | 正则 | 说明 |
|---|---|---|---|
| E1 | 内部邮箱 | （由字典拼出，见说明列） | 内部邮箱字典逐个精确匹配（字典取自内部仓库提交历史里的作者/提交者地址，剔除允许身份；明细见本机 `internal-identifiers.json`，不写进报告） |
| E2 | 邮箱地址（通用，逐个分类） | `[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}` | 通用邮箱形态，命中后逐个分类：属内部字典→按 E1 计；第三方公开邮箱→登记为误报 |
| C1 | 公司名 | 规则正则略（公司名与内部路由前缀） | 泄露闸 §7.2 第 4 条原样 |
| R1 | 内部仓库名 | `内部系统名清单（规则正则略）` | 内部仓库名与内部 npm scope |
| I1 | 内网/生产 IP | 规则正则略（内网段＋生产地址段） | 内网段＋生产地址段（§7.2 第 1 条），两侧不能紧邻数字或点 |
| D1 | 数据库地址 | 规则正则略（数据库地址协议＋口令环境变量名＋内部数据主机名） | JDBC / 数据库连接串形态、连接环境变量名、内部库名与容器名 |
| S1 | 口令字面量 | `(?i)(?:password\|passwd\|secret\|token)[a-z_]*\s*[:=]\s*['\"][^'\"\s]{4,}['\"]` | 泄露闸 §7.2 第 2 条原样 |
| S2 | 密钥/Token 特征 | `-----BEGIN [A-Z ]*PRIVATE KEY-----\|\bAKIA[0-9A-Z]{16}\b\|\bghp_[A-Za-z0-9]{36}\b\|\bgithub_pat_[A-Za-z0-9_]{22,}\b\|\bxox[baprs]-[A-Za-z0-9-]{10,}\b\|\bsk-[A-Za-z0-9]{20,}\b\|\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b\|(?i:\bBearer\s+[A-Za-z0-9._~+/=-]{16,})` | 私钥块、AWS / GitHub / Slack / OpenAI 密钥前缀、JWT、Bearer |
| G1 | 私有 Git URL | 规则正则略（私有 Git 服务域名与 git@／ssh 形态） | 内部 Git 服务、`git@主机:`、`ssh 协议形态`、内网风格 Git 域名 |
| G2 | GitHub URL（记录性，逐个核对归属） | `github\.com[:/]([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)` | 记录性：源码与产物里出现的每个 GitHub 链接都列出来逐个核对归属，确认不是私有 URL 才登记 |
| P1 | 手机号 | 规则正则略（11 位手机号形态） | 泄露闸 §7.2 第 3 条的 手机号 部分 |

### 6.2 结果总表（最终 HEAD `814f560e`）

| 范围 | 文件数 | 命中 | 已登记 | 未登记 | 判定 | 明细（规则×数量→登记号） |
|---|---|---|---|---|---|---|
| 整树（HEAD 的每个文件） | 42 | 4 | 4 | 0 | 通过（退出码 0） | C1×1→FP-01；E2×1→FP-02；E2×1→FP-03；G2×1→G2-01 |
| 全历史（全部引用可达的每个版本的每个文件＋提交身份与提交说明） | 61 | 16 | 16 | 0 | 通过（退出码 0） | C1×1→FP-01；E2×6→ID-01；E2×6→ID-02；E2×1→FP-02；E2×1→FP-03；G2×1→G2-01 |
| 构建产物（`apps/web/dist`，20 个文件） | 20 | 6 | 6 | 0 | 通过（退出码 0） | G2×5→G2-02；I1×1→FP-04 |

### 6.3 三个误报逐条记录（均在 `pnpm-lock.yaml`，行号为最终 HEAD）

| # | 文件路径 | 行号／依赖节点 | 命中规则 | 实际命中内容类别 | 为什么是误报 | 排除的精确范围 |
|---|---|---|---|---|---|---|
| FP-01 | `pnpm-lock.yaml` | 第 573 行；节点 `packages/@esbuild/android-arm64@0.18.20`；字段 `resolution.integrity` | C1（公司名 `演示公司\|演示公司\|`） | SHA-512 完整性校验串的 base64 载荷里的偶然子串：命中串 `` 位于 `sha512-Nz4rJcch…zBDXuVjh18zGq…tMHLQ==` 内部 | 该字段是 pnpm 从 npm registry 包元数据原样写入的 tarball 摘要，不是人工内容。已向公开 registry 取该包元数据，`dist.integrity` 与 lockfile 该行逐字一致 | 规则 C1 × 文件 `pnpm-lock.yaml` × 该依赖节点 × 该字段 × 「命中串整段落在一段 ≥43 字符的 base64 载荷内部」× 命中串等于 ``。同文件其他节点、其他字段、或不落在 base64 载荷内的 `` 仍会报出 |
| FP-02 | `pnpm-lock.yaml` | 第 3689 行；节点 `packages/glob@10.5.0`；字段 `deprecated` | E2（邮箱） | 第三方开源包 glob 的弃用说明里维护者的公开联系邮箱（地址略，已登记误报 FP-02/03） | `deprecated` 是 registry 上包作者发布的弃用公告原文，pnpm 原样抄入。该地址不在内部邮箱字典内（规则 E1 零命中），与本项目无关。已向 registry 核对 `deprecated` 文本一致 | 规则 E2 × 文件 × 该依赖节点 × 该字段 × 命中串等于 `（地址略）` |
| FP-03 | `pnpm-lock.yaml` | 第 3694 行；节点 `packages/glob@7.2.3`；字段 `deprecated` | E2（邮箱） | 同 FP-02（glob 的另一个版本，同一份公告） | 同 FP-02，已向 registry 核对 | 规则 E2 × 文件 × 该依赖节点 × 该字段 × 命中串等于 `（地址略）` |

### 6.4 其余命中（不属于「三个误报」，同样已登记）

| 登记号 | 位置 | 规则 | 内容 | 归类 | 排除范围 |
|---|---|---|---|---|---|
| FP-04 | 产物 `348.32b15777.async.js` | I1（内网 IP） | `内网地址` | antd 6.6.5 的 404 插图 SVG 路径数据里的坐标串（SVG 路径坐标串（原文略）），源码在 `antd/lib/result/noFound.js` | 文件名形态 `^\d+\.[0-9a-f]{8}\.async\.js$` × 「命中串落在未闭合的 `d:"…"` 路径数据内部」× 命中串等于 `内网地址` |
| ID-01／02 | 提交身份（作者／提交者邮箱，6 个提交 × 2 = 12 条） | E2 | 本地允许身份（10 条）与公开仓 GitHub noreply 身份（2 条，网页端 Initial commit） | 允许身份：本地身份＋本公开仓库自己的 GitHub 提交身份，与同步方案 §7.2「作者只有本地身份及公开仓库自己的提交者」一致 | 仅 `author.email`／`committer.email` 字段 × 命中串属于允许身份名单；同一邮箱出现在提交说明里仍会报出 |
| G2-01 | `apps/web/tests/setupTests.jsx:29` | G2 | `ant-design/ant-design` | 源码注释里的公开第三方 issue 链接 | 该文件 × 该归属 |
| G2-02 | 产物 `umi.*.js` | G2 | `formatjs/react-intl`（3 处）、`zloirock/core-js`（2 处） | 打进产物的第三方依赖自带文档链接／许可证横幅，均为公开仓库 | 文件名形态 `^umi\.[0-9a-f]{8}\.js$` × 这两个归属 |

### 6.5 按任务书 7 类逐项复核

| 类别 | 规则 | 整树 | 全历史 | 产物 | 结论 |
|---|---|---|---|---|---|
| 内部邮箱 | E1（E2 逐个分类） | 内部 0；E2 命中 2 条，均为第三方公开邮箱（FP-02／03） | 同左；提交身份 12 条均为允许身份 | 0 | 无内部邮箱 |
| 公司名 | C1 | 1 → FP-01 | 同左 | 0 | 无 |
| 内部仓库名 | R1 | 0 | 0 | 0 | 无 |
| 内网 IP | I1 | 0 | 0 | 1 → FP-04 | 无 |
| 数据库地址 | D1 | 0 | 0 | 0 | 无 |
| 密码及 Token | S1、S2 | 0 | 0 | 0 | 无 |
| 私有 Git URL | G1（G2 记录性） | 私有 0；公开链接 1 条（G2-01） | 同左 | 私有 0；公开链接 2 个归属（G2-02） | 无 |
| 附：手机号 | P1 | 0 | 0 | 0 | 无 |

### 6.6 登记项的反向验证（证明排除范围没有放宽）

用合成样本跑同一脚本、同一登记文件：

- 样本 1：形似 IP 的串不在 SVG 路径内、内网地址、`git@内部 Git 服务:`、lockfile 其他节点的 `` 与邮箱 → 7 个命中全部报为未登记（退出码 2）。
- 样本 2：同一段 base64 完整性串换到别的依赖节点、同一邮箱在同一节点但换到 `description` 字段、同样的 SVG 路径内容放进非 async chunk 文件名 → 3 个未登记，只有完全吻合形态的那 1 个被登记。

### 6.7 复现

```bash
cd （本地台账目录）/b2-2a
S=../scripts/fm-scan.py; R=本仓库
python3 $S tree    --repo $R --rev HEAD --dict internal-identifiers.json --triage fm-scan-triage.json
python3 $S history --repo $R          --dict internal-identifiers.json --triage fm-scan-triage.json
python3 $S dist    --dir  $R/apps/web/dist --dict internal-identifiers.json --triage fm-scan-triage.json
```

### 6.8 局限

- 规则式文本匹配，不是熵值／指纹型扫描器；能被编码或拆分存放的内容不在覆盖范围内。
- 内部邮箱按字典精确匹配（5 个地址，取自内部仓库提交历史并剔除允许身份），字典外的内部邮箱只能靠 E2 的通用形态兜住再人工分类。
- 同步方案 §7.2 的四条原始命令在这份 lockfile 上会报出 FP-01～03 三行。本轮只做了登记，没有改方案；建议方案下次修订时把这三条精确排除范围写进 §7.2。

## 七、完整依赖许可证清单

### 7.1 口径：三层分开记录，互不替代

| 层 | 定义 | 来源 |
|---|---|---|
| A 生产依赖 | `apps/web/package.json` 的 `dependencies` 出发的 lockfile 闭包 | `pnpm licenses list --prod --json` |
| B 进入 dist 的包 | webpack stats 里非 orphan 模块所属的包（**经 devDependencies 引入但被打进产物的 umi 运行时等也算在内**） | 一次性克隆的同 HEAD 构建 + stats 落盘 |
| C 开发依赖 | `devDependencies` 独有的闭包 | `pnpm licenses list --dev --json` |

只看 `--prod` 报告会漏掉 B 层里经 devDependencies 进产物的包，所以分发产物时的许可证义务应以 B 层为准。

### 7.2 生产依赖结论（A 层）

`pnpm licenses list --prod` 共 156 个包条目（165 个 名称@版本）：MIT、Apache-2.0、BSD-3-Clause、ISC、0BSD 五种，**全部是宽松许可证，无需采取任何措施**。全量清单见附录 7.6。

### 7.3 进入 dist 的包结论（B 层）

- 共 **111 个包**：84 个来自生产闭包，**27 个经 devDependencies 引入但被打进产物**。
- 许可证分布：MIT 100、BSD-3-Clause 5、ISC 4、Apache-2.0 2。**全部是宽松许可证，无需采取任何措施。**
- 经 devDependencies 进产物的 27 个包：`@formatjs/intl-utils@2.3.0`（MIT）、`@umijs/renderer-react@4.6.82`（MIT）、`classnames@2.5.1`（MIT）、`core-js@3.34.0`（MIT）、`d@1.0.2`（ISC）、`es5-ext@0.10.64`（ISC）、`event-emitter@0.3.7`（ISC）、`fast-deep-equal@3.1.3`（MIT）、`history@5.3.0`（MIT）、`intl-format-cache@4.3.1`（BSD-3-Clause）、`intl-messageformat@7.8.4`（BSD-3-Clause）、`intl-messageformat-parser@3.6.4`（BSD-3-Clause）、`invariant@2.2.4`（MIT）、`lodash@4.18.1`（MIT）、`process@0.11.10`（MIT）、`rc-util@5.44.4`（MIT）、`react-fast-compare@3.2.4`（MIT）、`react-helmet-async@1.3.0`（Apache-2.0）、`react-intl@3.12.1`（BSD-3-Clause）、`react-router@6.3.0`（MIT）、`react-router-dom@6.3.0`（MIT）、`regenerator-runtime@0.13.11`（MIT）、`shallow-equal@1.2.1`（MIT）、`shallowequal@1.1.0`（MIT）、`type@2.7.3`（ISC）、`umi@4.6.82`（MIT）、`warning@4.0.3`（MIT）
- 全量清单见附录 7.7。另有 1 个 15 字节的「buffer (ignored)」桩模块归属 `xlsx@0.18.5`，不另计。

### 7.4 开发依赖结论（C 层）与 7 个需关注的包

`pnpm licenses list --dev` 共 1234 个包条目（1403 个 名称@版本），按许可证：

- **MIT**：1181 个 名称@版本
- **ISC**：75 个 名称@版本
- **BSD-3-Clause**：34 个 名称@版本
- **CC0-1.0**：33 个 名称@版本
- **Apache-2.0**：28 个 名称@版本
- **BSD-2-Clause**：25 个 名称@版本
- **BlueOak-1.0.0**：6 个 名称@版本
- **(MIT OR CC0-1.0)**：5 个 名称@版本
- **Unlicense**：3 个 名称@版本
- **MPL-2.0**：3 个 名称@版本
- **0BSD**：2 个 名称@版本
- **AGPL-3.0-only**：1 个 名称@版本
- **Unknown**：1 个 名称@版本
- **Python-2.0**：1 个 名称@版本
- **CC-BY-4.0**：1 个 名称@版本
- **(Apache-2.0 OR MPL-1.1)**：1 个 名称@版本
- **(MIT AND Zlib)**：1 个 名称@版本
- **(MIT AND BSD-3-Clause)**：1 个 名称@版本
- **CC-BY-3.0**：1 个 名称@版本

其中不属于宽松许可证的共 8 个 名称@版本、**7 个包**（`lightningcss` 有两个版本），完整清单如下。7 个包**全部是传递依赖、全部只属于开发依赖、全部不进 dist**：

| 包名及版本 | 直接／传递 | 许可证 | 档位 | 只属开发依赖 | 进入 dist | 是否需要额外采取措施 |
|---|---|---|---|---|---|---|
| `@stagewise/toolbar` 0.6.2 | 传递 | AGPL-3.0-only | 强著佐权 | 是 | **否**（webpack 没有构建到它，0 个模块） | 不需要。只在 Umi 的 `stagewise` 配置打开时才会注入页面，本项目未开启；以后也不要在公开演示壳里开启，否则 AGPL 代码会进入开发态页面 |
| `lightningcss` 1.22.1、1.33.0 | 传递 | MPL-2.0 | 文件级著佐权 | 是 | **否**（webpack 没有构建到它，0 个模块） | 不需要。构建期 CSS 处理器（Rust 原生二进制，经 napi 调用），只处理样式，不随产物分发 |
| `webpack-5-chain` 8.0.1 | 传递 | MPL-2.0 | 文件级著佐权 | 是 | **否**（webpack 没有构建到它，0 个模块） | 不需要。只被 `@umijs/bundler-mako` 使用；本项目用 webpack 构建，mako 未启用 |
| `@umijs/bundler-mako` 0.11.10 | 传递 | Unknown | 未知（包元数据缺 license 字段） | 是 | **否**（webpack 没有构建到它，0 个模块） | 不需要。备选打包器，本项目未启用、不进产物。可选：向上游提 issue 补 license 字段 |
| `caniuse-lite` 1.0.30001835 | 传递 | CC-BY-4.0 | 需署名 | 是 | **否**（webpack 没有构建到它，0 个模块） | 分发产物不需要。它是 browserslist 的构建期数据，不进产物；只有连同 `node_modules` 一起再分发时才需按 CC-BY-4.0 署名 |
| `harmony-reflect` 1.6.2 | 传递 | (Apache-2.0 OR MPL-1.1) | 文件级著佐权（可按 Apache-2.0 使用） | 是 | **否**（webpack 没有构建到它，0 个模块） | 不需要。只在 Jest 里经 `identity-obj-proxy` 用到；许可证二选一，可按 Apache-2.0 使用 |
| `spdx-exceptions` 2.5.0 | 传递 | CC-BY-3.0 | 需署名 | 是 | **否**（webpack 没有构建到它，0 个模块） | 分发产物不需要。它是 stylelint 链路在 lint 期查的许可证例外清单，不进产物；连同 `node_modules` 再分发时才需按 CC-BY-3.0 署名 |

依赖链（谁引入的）：

| 包 | 直接依赖它的包 | 从直接依赖出发的最短链 |
|---|---|---|
| `@stagewise/toolbar@0.6.2` | `@umijs/preset-umi@4.6.82` | `@umijs/max@4.6.82` → `umi@4.6.82` → `@umijs/preset-umi@4.6.82` → `@stagewise/toolbar@0.6.2` |
| `lightningcss@1.22.1` | `@umijs/bundler-webpack@4.6.82` | `@umijs/max@4.6.82` → `umi@4.6.82` → `@umijs/bundler-webpack@4.6.82` → `lightningcss@1.22.1` |
| `lightningcss@1.33.0` | `@tailwindcss/node@4.3.5`、`minimizer-webpack-plugin@5.16.2`、`vite@4.5.2` | `@umijs/max@4.6.82` → `@umijs/plugins@4.6.82` → `@tailwindcss/webpack@4.3.5` → `@tailwindcss/node@4.3.5` → `lightningcss@1.33.0` |
| `webpack-5-chain@8.0.1` | `@umijs/bundler-mako@0.11.10` | `@umijs/max@4.6.82` → `umi@4.6.82` → `@umijs/preset-umi@4.6.82` → `@umijs/bundler-mako@0.11.10` → `webpack-5-chain@8.0.1` |
| `@umijs/bundler-mako@0.11.10` | `@umijs/preset-umi@4.6.82` | `@umijs/max@4.6.82` → `umi@4.6.82` → `@umijs/preset-umi@4.6.82` → `@umijs/bundler-mako@0.11.10` |
| `caniuse-lite@1.0.30001835` | `autoprefixer@10.7.1`、`browserslist@4.30.0` | `@umijs/lint@4.6.82` → `@babel/core@7.23.6` → `@babel/helper-compilation-targets@7.29.17` → `browserslist@4.30.0` → `caniuse-lite@1.0.30001835` |
| `harmony-reflect@1.6.2` | `identity-obj-proxy@3.0.0` | `@umijs/max@4.6.82` → `umi@4.6.82` → `@umijs/test@4.6.82` → `identity-obj-proxy@3.0.0` → `harmony-reflect@1.6.2` |
| `spdx-exceptions@2.5.0` | `spdx-expression-parse@3.0.1` | `@umijs/max@4.6.82` → `stylelint@14.8.2` → `meow@9.0.0` → `normalize-package-data@3.0.3` → `validate-npm-package-license@3.0.4` → `spdx-expression-parse@3.0.1` → `spdx-exceptions@2.5.0` |

### 7.5 `@umijs/bundler-mako` 的「Unknown」

该包的 `package.json` 没有 `license` 字段，包内也没有 LICENSE 文件，所以工具报 Unknown。核实到的旁证：其 `repository` 指向公开仓库 `umijs/mako`，该仓库的 LICENSE 是 MIT（Copyright (c) 2023-present Ant UED）；同版本的配套包 `@umijs/mako@0.11.10` 与平台二进制包 `@umijs/mako-linux-x64-gnu@0.11.10` 都声明 MIT。按 MIT 看待，置信度中等；本项目不需要它进产物，不影响任何结论。

### 7.6 附录 A：生产依赖全量清单（165 个 名称@版本）

- **MIT**（151 个 名称@版本）：`@ant-design/colors@8.0.1`、`@ant-design/cssinjs-utils@2.1.2`、`@ant-design/cssinjs-utils@2.1.3`、`@ant-design/cssinjs@2.2.0`、`@ant-design/fast-color@3.0.1`、`@ant-design/icons-svg@4.6.0`、`@ant-design/icons@6.3.4`、`@ant-design/pro-components@3.1.15-2`、`@ant-design/react-slick@2.0.0`、`@babel/code-frame@7.29.20`、`@babel/generator@7.29.21`、`@babel/helper-globals@7.29.17`、`@babel/helper-module-imports@7.29.17`、`@babel/helper-string-parser@7.29.20`、`@babel/helper-validator-identifier@7.29.20`、`@babel/parser@7.29.21`、`@babel/runtime@7.29.20`、`@babel/runtime@8.1.8`、`@babel/template@7.29.17`、`@babel/traverse@7.29.20`、`@babel/types@7.29.20`、`@ctrl/tinycolor@4.3.2`、`@dnd-kit/accessibility@3.1.1`、`@dnd-kit/core@6.3.1`、`@dnd-kit/modifiers@9.0.0`、`@dnd-kit/sortable@10.0.0`、`@dnd-kit/utilities@3.2.2`、`@emotion/babel-plugin@11.13.5`、`@emotion/cache@11.14.0`、`@emotion/css@11.13.5`、`@emotion/hash@0.8.0`、`@emotion/hash@0.9.2`、`@emotion/memoize@0.9.0`、`@emotion/react@11.14.0`、`@emotion/serialize@1.3.3`、`@emotion/sheet@1.4.0`、`@emotion/unitless@0.10.0`、`@emotion/unitless@0.7.5`、`@emotion/use-insertion-effect-with-fallbacks@1.2.0`、`@emotion/utils@1.4.2`、`@emotion/weak-memoize@0.4.0`、`@jridgewell/gen-mapping@0.3.13`、`@jridgewell/resolve-uri@3.1.3`、`@jridgewell/sourcemap-codec@1.6.0`、`@jridgewell/trace-mapping@0.3.31`、`@rc-component/async-validator@6.0.1`、`@rc-component/cascader@1.22.0`、`@rc-component/checkbox@2.0.0`、`@rc-component/collapse@1.2.0`、`@rc-component/color-picker@3.1.1`、`@rc-component/context@2.0.2`、`@rc-component/dialog@1.10.0`、`@rc-component/drawer@1.4.4`、`@rc-component/dropdown@1.0.3`、`@rc-component/form@1.8.6`、`@rc-component/image@1.10.1`、`@rc-component/input-number@1.6.2`、`@rc-component/input@1.3.1`、`@rc-component/listy@1.2.3`、`@rc-component/mentions@1.12.0`、`@rc-component/menu@1.5.0`、`@rc-component/mini-decimal@1.1.4`、`@rc-component/motion@1.4.0`、`@rc-component/mutate-observer@2.0.2`、`@rc-component/notification@2.0.9`、`@rc-component/overflow@1.0.2`、`@rc-component/pagination@1.4.0`、`@rc-component/picker@1.12.2`、`@rc-component/portal@2.2.1`、`@rc-component/progress@1.0.3`、`@rc-component/qrcode@2.0.0`、`@rc-component/rate@1.0.2`、`@rc-component/resize-observer@1.1.2`、`@rc-component/segmented@1.4.0`、`@rc-component/select@1.10.1`、`@rc-component/slider@1.1.1`、`@rc-component/steps@1.2.5`、`@rc-component/switch@1.0.4`、`@rc-component/table@1.11.1`、`@rc-component/table@1.12.1`、`@rc-component/tabs@1.13.0`、`@rc-component/tooltip@1.5.3`、`@rc-component/tour@2.4.1`、`@rc-component/tree-select@1.16.1`、`@rc-component/tree@1.4.0`、`@rc-component/trigger@3.10.1`、`@rc-component/upload@1.1.1`、`@rc-component/util@1.14.1`、`@rc-component/virtual-list@1.6.1`、`@types/parse-json@4.0.2`、`@types/prop-types@15.7.15`、`@types/react@18.3.33`、`@umijs/route-utils@4.0.3`、`antd-style@4.1.0`、`antd@6.6.5`、`babel-plugin-macros@3.1.0`、`callsites@3.1.0`、`clsx@1.2.1`、`clsx@2.1.1`、`compute-scroll-into-view@3.2.2`、`convert-source-map@1.9.0`、`cosmiconfig@7.1.0`、`csstype@3.2.4`、`dayjs@1.11.14`、`dayjs@1.11.23`、`debug@4.4.3`、`dequal@2.0.3`、`error-ex@1.3.4`、`es-errors@1.3.0`、`escape-string-regexp@4.0.0`、`find-root@1.1.0`、`function-bind@1.1.2`、`hasown@2.0.4`、`import-fresh@3.3.1`、`is-arrayish@0.2.1`、`is-core-module@2.19.0`、`is-mobile@5.0.0`、`js-tokens@4.0.0`、`jsesc@3.1.0`、`json-parse-even-better-errors@2.3.1`、`json2mq@0.2.0`、`lines-and-columns@1.2.4`、`lodash-es@4.18.1`、`loose-envify@1.4.0`、`moment@2.31.0`、`ms@2.1.3`、`object-assign@4.1.1`、`parent-module@1.0.1`、`parse-json@5.2.0`、`path-parse@1.0.7`、`path-to-regexp@8.4.2`、`path-type@4.0.0`、`prop-types@15.8.1`、`react-dom@18.3.1`、`react-draggable@4.4.6`、`react-is@16.13.1`、`react-is@19.3.1`、`react@18.3.1`、`resolve-from@4.0.0`、`resolve@1.22.14`、`safe-stable-stringify@2.5.0`、`scheduler@0.23.2`、`scroll-into-view-if-needed@3.2.1`、`string-convert@0.2.1`、`stylis@4.2.0`、`stylis@4.4.0`、`supports-preserve-symlinks-flag@1.0.0`、`swr@2.5.1`、`throttle-debounce@5.0.2`、`use-merge-value@1.2.0`、`use-sync-external-store@1.7.0`
- **Apache-2.0**（9 个 名称@版本）：`adler-32@1.3.1`、`cfb@1.2.2`、`codepage@1.15.0`、`crc-32@1.2.2`、`frac@1.1.2`、`ssf@0.11.2`、`wmf@1.0.2`、`word@0.3.0`、`xlsx@0.18.5`
- **BSD-3-Clause**（2 个 名称@版本）：`hoist-non-react-statics@3.3.2`、`source-map@0.5.7`
- **ISC**（2 个 名称@版本）：`picocolors@1.1.1`、`yaml@1.10.3`
- **0BSD**（1 个 名称@版本）：`tslib@2.9.1`

### 7.7 附录 B：进入 dist 的包全量清单（111 个）

| 包 | 版本 | 许可证 | 来源 | 模块数 |
|---|---|---|---|---|
| `@ant-design/colors` | 6.0.0, 8.0.1 | MIT | 生产闭包 | 4 |
| `@ant-design/cssinjs` | 2.2.0 | MIT | 生产闭包 | 30 |
| `@ant-design/cssinjs-utils` | 2.1.3 | MIT | 生产闭包 | 13 |
| `@ant-design/fast-color` | 3.0.1 | MIT | 生产闭包 | 3 |
| `@ant-design/icons` | 4.8.3, 6.3.4 | MIT | 生产闭包 | 79 |
| `@ant-design/icons-svg` | 4.6.0 | MIT | 生产闭包 | 66 |
| `@ant-design/pro-components` | 3.1.15-2 | MIT | 生产闭包 | 375 |
| `@babel/runtime` | 7.23.6, 7.29.20 | MIT | 生产闭包 | 78 |
| `@ctrl/tinycolor` | 3.6.1, 4.3.2 | MIT | 生产闭包 | 9 |
| `@emotion/cache` | 11.14.0 | MIT | 生产闭包 | 1 |
| `@emotion/css` | 11.13.5 | MIT | 生产闭包 | 2 |
| `@emotion/hash` | 0.8.0, 0.9.2 | MIT | 生产闭包 | 2 |
| `@emotion/memoize` | 0.9.0 | MIT | 生产闭包 | 1 |
| `@emotion/react` | 11.14.0 | MIT | 生产闭包 | 2 |
| `@emotion/serialize` | 1.3.3 | MIT | 生产闭包 | 1 |
| `@emotion/sheet` | 1.4.0 | MIT | 生产闭包 | 1 |
| `@emotion/unitless` | 0.10.0, 0.7.5 | MIT | 生产闭包 | 2 |
| `@emotion/use-insertion-effect-with-fallbacks` | 1.2.0 | MIT | 生产闭包 | 1 |
| `@emotion/utils` | 1.4.2 | MIT | 生产闭包 | 1 |
| `@emotion/weak-memoize` | 0.4.0 | MIT | 生产闭包 | 1 |
| `@formatjs/intl-utils` | 2.3.0 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `@rc-component/async-validator` | 6.0.1 | MIT | 生产闭包 | 27 |
| `@rc-component/cascader` | 1.22.0 | MIT | 生产闭包 | 21 |
| `@rc-component/checkbox` | 2.0.0 | MIT | 生产闭包 | 1 |
| `@rc-component/collapse` | 1.2.0 | MIT | 生产闭包 | 5 |
| `@rc-component/color-picker` | 3.1.1 | MIT | 生产闭包 | 14 |
| `@rc-component/context` | 2.0.2 | MIT | 生产闭包 | 3 |
| `@rc-component/dialog` | 1.10.0 | MIT | 生产闭包 | 9 |
| `@rc-component/drawer` | 1.4.4 | MIT | 生产闭包 | 8 |
| `@rc-component/dropdown` | 1.0.3 | MIT | 生产闭包 | 5 |
| `@rc-component/form` | 1.8.6 | MIT | 生产闭包 | 17 |
| `@rc-component/image` | 1.10.1 | MIT | 生产闭包 | 18 |
| `@rc-component/input` | 1.3.1 | MIT | 生产闭包 | 11 |
| `@rc-component/input-number` | 1.6.2 | MIT | 生产闭包 | 6 |
| `@rc-component/menu` | 1.5.0 | MIT | 生产闭包 | 25 |
| `@rc-component/mini-decimal` | 1.1.4 | MIT | 生产闭包 | 6 |
| `@rc-component/motion` | 1.4.0 | MIT | 生产闭包 | 12 |
| `@rc-component/mutate-observer` | 2.0.2 | MIT | 生产闭包 | 3 |
| `@rc-component/notification` | 2.0.9 | MIT | 生产闭包 | 13 |
| `@rc-component/overflow` | 1.0.2 | MIT | 生产闭包 | 7 |
| `@rc-component/pagination` | 1.4.0 | MIT | 生产闭包 | 7 |
| `@rc-component/picker` | 1.12.2 | MIT | 生产闭包 | 71 |
| `@rc-component/portal` | 2.2.1 | MIT | 生产闭包 | 8 |
| `@rc-component/progress` | 1.0.3 | MIT | 生产闭包 | 8 |
| `@rc-component/rate` | 1.0.2 | MIT | 生产闭包 | 5 |
| `@rc-component/resize-observer` | 1.1.2 | MIT | 生产闭包 | 5 |
| `@rc-component/segmented` | 1.4.0 | MIT | 生产闭包 | 2 |
| `@rc-component/select` | 1.10.1 | MIT | 生产闭包 | 35 |
| `@rc-component/slider` | 1.1.1 | MIT | 生产闭包 | 16 |
| `@rc-component/steps` | 1.2.5 | MIT | 生产闭包 | 7 |
| `@rc-component/switch` | 1.0.4 | MIT | 生产闭包 | 1 |
| `@rc-component/table` | 1.11.1 | MIT | 生产闭包 | 47 |
| `@rc-component/tabs` | 1.13.0 | MIT | 生产闭包 | 19 |
| `@rc-component/tooltip` | 1.5.3 | MIT | 生产闭包 | 4 |
| `@rc-component/tree` | 1.4.0 | MIT | 生产闭包 | 15 |
| `@rc-component/tree-select` | 1.16.1 | MIT | 生产闭包 | 17 |
| `@rc-component/trigger` | 3.10.1 | MIT | 生产闭包 | 16 |
| `@rc-component/upload` | 1.1.1 | MIT | 生产闭包 | 7 |
| `@rc-component/util` | 1.14.1 | MIT | 生产闭包 | 39 |
| `@rc-component/virtual-list` | 1.6.1 | MIT | 生产闭包 | 20 |
| `@umijs/renderer-react` | 4.6.82 | MIT | 经 devDependencies 引入、被打进产物 | 8 |
| `@umijs/route-utils` | 4.0.3 | MIT | 生产闭包 | 6 |
| `antd` | 6.6.5 | MIT | 生产闭包 | 565 |
| `antd-style` | 4.1.0 | MIT | 生产闭包 | 34 |
| `classnames` | 2.5.1 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `clsx` | 2.1.1 | MIT | 生产闭包 | 1 |
| `compute-scroll-into-view` | 3.2.2 | MIT | 生产闭包 | 1 |
| `core-js` | 3.34.0 | MIT | 经 devDependencies 引入、被打进产物 | 474 |
| `d` | 1.0.2 | ISC | 经 devDependencies 引入、被打进产物 | 1 |
| `dayjs` | 1.11.14, 1.11.23 | MIT | 生产闭包 | 15 |
| `dequal` | 2.0.3 | MIT | 生产闭包 | 1 |
| `es5-ext` | 0.10.64 | ISC | 经 devDependencies 引入、被打进产物 | 14 |
| `event-emitter` | 0.3.7 | ISC | 经 devDependencies 引入、被打进产物 | 1 |
| `fast-deep-equal` | 3.1.3 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `history` | 5.3.0 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `hoist-non-react-statics` | 3.3.2 | BSD-3-Clause | 生产闭包 | 1 |
| `intl-format-cache` | 4.3.1 | BSD-3-Clause | 经 devDependencies 引入、被打进产物 | 1 |
| `intl-messageformat` | 7.8.4 | BSD-3-Clause | 经 devDependencies 引入、被打进产物 | 3 |
| `intl-messageformat-parser` | 3.6.4 | BSD-3-Clause | 经 devDependencies 引入、被打进产物 | 5 |
| `invariant` | 2.2.4 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `is-mobile` | 5.0.0 | MIT | 生产闭包 | 1 |
| `lodash` | 4.18.1 | MIT | 经 devDependencies 引入、被打进产物 | 31 |
| `lodash-es` | 4.18.1 | MIT | 生产闭包 | 154 |
| `moment` | 2.31.0 | MIT | 生产闭包 | 2 |
| `path-to-regexp` | 8.4.2 | MIT | 生产闭包 | 1 |
| `process` | 0.11.10 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `prop-types` | 15.8.1 | MIT | 生产闭包 | 3 |
| `rc-util` | 5.44.4 | MIT | 经 devDependencies 引入、被打进产物 | 4 |
| `react` | 18.3.1 | MIT | 生产闭包 | 4 |
| `react-dom` | 18.3.1 | MIT | 生产闭包 | 3 |
| `react-fast-compare` | 3.2.4 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `react-helmet-async` | 1.3.0 | Apache-2.0 | 经 devDependencies 引入、被打进产物 | 1 |
| `react-intl` | 3.12.1 | BSD-3-Clause | 经 devDependencies 引入、被打进产物 | 11 |
| `react-is` | 16.13.1, 19.3.1 | MIT | 生产闭包 | 3 |
| `react-router` | 6.3.0 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `react-router-dom` | 6.3.0 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `regenerator-runtime` | 0.13.11 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `safe-stable-stringify` | 2.5.0 | MIT | 生产闭包 | 2 |
| `scheduler` | 0.23.2 | MIT | 生产闭包 | 2 |
| `scroll-into-view-if-needed` | 3.2.1 | MIT | 生产闭包 | 1 |
| `shallow-equal` | 1.2.1 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `shallowequal` | 1.1.0 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `stylis` | 4.2.0, 4.4.0 | MIT | 生产闭包 | 13 |
| `swr` | 2.5.1 | MIT | 生产闭包 | 4 |
| `throttle-debounce` | 5.0.2 | MIT | 生产闭包 | 1 |
| `type` | 2.7.3 | ISC | 经 devDependencies 引入、被打进产物 | 5 |
| `umi` | 4.6.82 | MIT | 经 devDependencies 引入、被打进产物 | 2 |
| `use-merge-value` | 1.2.0 | MIT | 生产闭包 | 1 |
| `use-sync-external-store` | 1.7.0 | MIT | 生产闭包 | 2 |
| `warning` | 4.0.3 | MIT | 经 devDependencies 引入、被打进产物 | 1 |
| `xlsx` | 0.18.5 | Apache-2.0 | 生产闭包 | 1 |

## 八、测试和构建结果（最终 HEAD `814f560e` 重新验收）

| # | 步骤 | 结果 | 证据（`b2-2a/`） |
|---|---|---|---|
| 1 | `pnpm install --frozen-lockfile`（官方源，不读用户 `.npmrc`） | 通过，exit 0 | `final-install.log` |
| 2 | `pnpm tsc` | 通过，0 错误 | `final-tsc.log` |
| 3 | `pnpm jest src/pages/FinanceMock src/utils` | 通过，4 套 38/38 | `final-jest.log` |
| 4 | `pnpm build`（先删旧 dist 干净构建） | 通过，Compiled successfully（11.85s），20 个文件 | `final-build.log`、`dist-hashes-final.txt` |
| 5 | `pnpm dev`（默认配置） | 通过，Umi v4.6.82 监听 8000，编译无错，四个路由 HTTP 200，日志无错误 | `final-dev.log` |
| 6 | 真实浏览器验证 | 通过，9/9（第三节） | `static-spa-run1.log`（服务端请求记录） |
| 7 | 构建产物敏感扫描 | 通过，6 个命中全部已登记 | `scan-dist-final.json` |
| 8 | 全历史 Git 敏感扫描 | 通过，16 个命中全部已登记 | `scan-history-final.json` |
| 9 | 生产及开发依赖许可证报告 | 通过，无强制措施项 | `licenses-prod.json`、`licenses-dev.json`、`license-summary.json` |
| 附 | 整树敏感扫描 | 通过，4 个命中全部已登记 | `scan-tree-final.json` |
| 附 | Node 18／20／22 矩阵（一次性克隆） | 全过（第四节） | `node-v*-*.log`、`node-matrix-summary.log` |
| 附 | 改动文件闸：`tsc` 0 错、ESLint 0、Prettier 检查通过 | 通过 | `pre-commit-tsc.log` |

## 九、V4 遗留缺陷说明

- **状态：未修复。本轮按边界没有碰它，也没有标记为已修复。**
- 现象（2026-12-18 `/verify` 记录）：新建凭证时点「新增分录行」会把已有行里填好的内容洗空；初始第 1 行是只读态的死行；取消后重开残留脏行。结果是**新建凭证流程实际不可用**。
- 位置：共享前缀内的 `apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx`（相关代码区 `:43-46`、`:272-277`）。本轮共享前缀 16 个文件与快照逐字节一致，缺陷状态与盘点时相同；本轮未在浏览器复测。
- 影响：同步方案 §7.4 第 5 项里的「新建」不可用。种子凭证的审核／过账／红冲不受 V4 影响。
- README「当前功能」里的「已知问题」一条保持原样。
- 现有 38 个单测全是纯逻辑用例，覆盖不到这类交互缺陷；修复时应补组件级用例。

## 十、尚未解决的事项

| # | 事项 | 归属 | 说明 |
|---|---|---|---|
| 1 | 公开发布授权 | 待你决定 | README 已标「待授权」，无 LICENSE。授权前不应推送为可复用的公开代码 |
| 2 | 推送与 PR | 本轮禁止 | 分支 `feature/b2-project-shell`（5 个提交）未推、无 upstream；推送后须走 PR 且选 Create a merge commit |
| 3 | V4 新建凭证缺陷 | 独立后续工作包 | 见第九节 |
| 4 | 独立仓写操作实测 | 后续验证 | 审核／过账／红冲／导出 Excel／备份导入导出没有在独立仓的真实浏览器里跑过，建议随 V4 修复一并验证 |
| 5 | Node 26 验证 | 待环境 | 本机无 26；方法见第四节 |
| 6 | 「退出登录」小修的取舍 | 待你确认 | 见第二节；不认可则回退 `a674ea9a` |
| 7 | 观察项 O-1～O-4 | 待定是否立项 | 标题不随重定向更新、无 favicon、`autocomplete` 提示、跨目录构建不可逐字节复现 |
| 8 | 泄露闸 §7.2 与 lockfile 假阳性 | 待你定口径 | 三条精确排除范围已登记在证据目录；是否回写进同步方案 §7.2 由你定 |
| 9 | 静态部署的 history 回退 | 部署时注意 | README 已写明；实际托管配置在发布时落实 |
| 10 | 沿袭项（非本轮范围） | 待你确认 | 公开发布权利归属、仓库级合并开关与保护规则的网页核对（同步方案 b2 发布前置检查） |

## 十一、B2-2 最终验收是否通过

按同步方案 §7.4「独立运行验证清单（六项）」与 §8.2 b2 验收列逐条对照：

| 验收项 | 结论 | 依据 |
|---|---|---|
| §7.4-1 干净环境 `pnpm install` | 通过 | 官方源、不读用户 `.npmrc` 的 frozen install 成功；Node 18／20／22 三版本一致 |
| §7.4-2 `pnpm tsc` | 通过 | 0 错误 |
| §7.4-3 Jest 4 套全过 | 通过 | 4 套 38/38 |
| §7.4-4 build 后产物 grep 内网／公司名 | 通过 | 产物扫描零真实命中（仅 1 处 SVG 坐标串，已登记 FP-04） |
| §7.4-5 `pnpm dev` 登录进入两页，各功能可用 | **部分通过** | 登录、工作台、凭证管理、404、刷新、退出登录在真实浏览器全过；**「新建」因 V4 不可用**；审核／过账／红冲／导出 Excel／备份导入导出本轮未在独立仓真实浏览器执行 |
| §7.4-6 Network 无 `/api` 请求 | 通过 | 最终产物两次抓取合计 105 条请求，0 个 `/api/`，0 个站外；服务端日志 196 条同样 0 个 `/api/`；dev 服务器同样 |
| §7.2 整仓与全历史 0 命中 | 通过（带登记） | 零未登记命中；3 处 lockfile 假阳性已逐条登记精确排除范围 |
| §7.2 作者只有本地身份 | 通过 | 仅本地身份＋本公开仓库自己的网页端提交身份 |
| `origin/main` 上有双亲合并提交 | **未满足** | 本轮禁止推送与 PR；subtree 双亲合并目前只在本地分支 |
| 交换分支保护已设 | 沿用上一轮核对 | 上一轮匿名 API 查到两条分支 `protected=true`；本轮未复核 |

**结论：**

- **B2-2A：通过。** 六项任务全部完成，最终 HEAD 重新验收 9 步全过，真实浏览器 9/9。
- **B2-2 整体：尚不能宣布最终通过。** 本地可验部分已全部过关，还差三件：① V4 修复（否则 §7.4-5 只能停在部分通过）；② 独立仓里把写操作在真实浏览器跑一遍；③ 发布前置——公开授权后加 LICENSE、推送并经 PR 合入 main 形成双亲合并提交。

---

## 附：证据索引（`（本地台账目录）/`）

| 文件 | 内容 |
|---|---|
| `b2-2a/final-install.log`、`final-tsc.log`、`final-jest.log`、`final-build.log`、`final-dev.log` | 最终 HEAD 重新验收 1–5 步日志 |
| `b2-2a/node-matrix-summary.log`、`node-v18.20.8-*`、`node-v20.20.1-*`、`node-v22.23.1-*` | Node 矩阵（一次性克隆，最终 HEAD） |
| `b2-2a/static-spa-run1.log` | 验证用静态服务的 196 条请求记录（两轮浏览器验证的服务端侧） |
| `b2-2a/dist-hashes-run1.txt`、`dist-hashes-final.txt` | 首轮与最终产物的逐文件 SHA-256 |
| `b2-2a/scan-tree-final.json`、`scan-history-final.json`、`scan-dist-final.json`、`final-scan-summary.log` | 最终 HEAD 三项扫描的结构化结果与汇总 |
| `b2-2a/scan-*-discovery.json` | 未带登记文件的发现轮结果（证明 3 个 lockfile 误报不是事后豁免出来的） |
| `b2-2a/fm-scan-triage.json` | 误报登记（每条含规则、节点、字段、结构条件、类别、原因、证据） |
| `b2-2a/internal-identifiers.json` | 内部邮箱字典（权限 600，地址明细不写进报告） |
| `b2-2a/licenses-prod.json`、`licenses-dev.json`、`licenses-prod.err`、`licenses-dev.err` | `pnpm licenses list` 原始输出（err 为空） |
| `b2-2a/license-graph.json`、`license-graph-targets.txt` | lockfile 依赖闭包、反向依赖链 |
| `b2-2a/webpack-stats.json.gz`（gzip 压缩，原始 25 MB）、`stats-build.log`、`dist-packages.json` | webpack stats 与「哪些包进产物」的判定 |
| `b2-2a/license-summary.json` | 许可证三层汇总 |
| `b2-2a/pre-commit-tsc.log` | 提交前类型检查 |

---

## 十二之后：合并收尾回填（2026-12-22，发布授权后）

**三决定（用户当轮明确）**：公开发布授权【已授权】、小修 `a674ea9a`【保留】、LICENSE【暂不加】。

**推送前闸（全部通过）**：泄露闸 §7.2 公开仓形态七项（四条 grep 仅 lockfile 3 行已登记误报、全历史 0、作者仅 syn167＋本仓 GitHub 身份、边界 lint 0）；fm-scan 三项 exit 0（tree 4/4、history 16/16、dist 6/6，untriaged=0）；`pnpm install --frozen-lockfile`、`pnpm tsc` 0 错误、Jest 4 套 38/38、`pnpm build` 通过。

**合并终态**：

- `feature/b2-project-shell`（尖 `814f560e`）推送远端 → PR #1 → 网页 **Create a merge commit** 合入 `main`。
- **合并提交 `32a70091dbe5ecefde1a038158458eb7fca7c911`**，双亲 `69e4f3d`（旧 main）＋`814f560`（任务分支尖），标题「Merge pull request #1 from CharlesTsang2019/feature/b2-project-shell」。
- 前缀树三对照相等：`main:apps/web/src/pages/FinanceMock` ＝ `814f560:$P` ＝ `6af79c24` 快照根树 ＝ `06f7b39e`（小修与 README 两笔均未触碰前缀）。
- 工作树干净；本地任务分支已删，远端任务分支随合并删除；远端现状仅 `main`（`32a7009`）＋ `sync/finance-mock`（`6af79c24`）。

**对第十节／第十一节的更新**：

- 未解决事项：#1 公开发布授权【已解决：已授权】；#2 推送与 PR【已解决】；#6 小修取舍【已解决：保留】；其余 #3 V4、#4 独立仓写操作实测、#5 Node 26、#7 观察项、#8 假阳性口径、#9 静态部署 history、#10 沿袭项仍按原状遗留。
- 验收表「`origin/main` 上有双亲合并提交」：**已满足**（`32a70091`）。
- §7.4-5 仍为**部分通过**（V4 未修，写操作未实测）；B2-2 整体的第 ③ 件发布前置已完成，①②仍待后续工作包。
