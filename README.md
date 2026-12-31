# erp-finance-mock

ERP 财务模块的前端演示应用：用演示数据跑通财务工作台与凭证管理，不依赖后端、数据库和登录系统，数据全部保存在浏览器 `localStorage`。模块由内部项目提取，共享目录通过 Git Subtree 同步。

## 当前功能

- **财务工作台**：统计卡片、待审核列表、期末检查提醒、演示数据重置、备份导出／导入。
- **基础设置**：账套参数、会计期间、会计科目、辅助核算档案、往来单位对照、付款方式与银行账户、现金流量项目、凭证模板。全部为演示数据（浏览器 `localStorage`），支持查询、详情与模拟新增／编辑；凭证模板保存前按样例金额试算。
- **凭证管理**：查询、新建／编辑、审核、过账、红冲、导出 Excel。新建凭证支持多条分录行编辑，已填内容在新增行时保留。

## 环境要求

| 工具 | 要求 | 实际验证版本 | 说明 |
|---|---|---|---|
| Node.js | **最低 22** | 22.23.1 | 下限由 `package.json` 的 `engines.node`（`>=22`）声明。Node 18、20 能跑通安装、类型检查、单测和构建，但不列为受支持版本；Node 26 尚未验证，是下一步优先验证的版本，验证通过前不声明兼容 |
| pnpm | 10.32.1 | 10.32.1 | 由根 `package.json` 的 `packageManager` 字段固定 |

## 快速开始

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:8000/user/login>，输入任意用户名即可进入演示。

## 常用命令

以下命令都在仓库根目录执行。

| 命令 | 作用 |
|---|---|
| `pnpm dev` | 启动开发服务器（默认 8000 端口） |
| `pnpm build` | 生产构建，产物在 `apps/web/dist/` |
| `pnpm tsc` | TypeScript 类型检查 |
| `pnpm jest` | 运行全部单元测试 |
| `pnpm jest src/pages/FinanceMock src/utils` | 只跑共享模块与契约文件的单测 |
| `pnpm openapi` | 按接口契约 `apps/web/src/pages/FinanceMock/contract/finance-openapi.json` 重新生成 `apps/web/src/services/finance/`（生成物勿手改） |
| `pnpm start:finance-mock` | 启动带 Mock 接口的演示（等同 `pnpm dev`；设置 `MOCK=none` 可关闭 Mock） |

开发服务器和生产构建都是纯前端页面：**生产构建不自带任何 mock 服务或后端**，演示数据只存在于访问者自己的浏览器里，清掉浏览器数据即恢复种子数据。

路由是浏览器 history 模式：把 `apps/web/dist/` 部署成静态站点时，托管方要把未命中的路径回退到 `index.html`，否则直接打开或刷新 `/user/login` 以外的地址会得到 404。

## 目录结构

```
erp-finance-mock/
├── package.json                              根级脚本入口
├── pnpm-workspace.yaml                       workspace 与版本目录（antd、pro-components）
├── pnpm-lock.yaml
└── apps/web/
    ├── config/                               Umi Max 配置与路由
    ├── src/
    │   ├── app.tsx                           演示会话、布局、antd <App>
    │   ├── requestErrorConfig.ts             请求拦截器：业务信封成功判定＋统一失败提示
    │   ├── services/finance/                 由接口契约生成的 Service（勿手改）
    │   ├── pages/User/Login/                 演示登录页
    │   ├── pages/404.tsx
    │   ├── pages/FinanceMock/                ★ 共享模块目录
    │   ├── utils/excelExport.ts              ◇ 宿主契约文件
    │   ├── components/ProDescriptions/       ◇ 宿主契约文件
    │   └── styles/useDetailModalStyles.ts    ◇ 宿主契约文件
    └── tests/setupTests.jsx
```

- ★ 共享模块目录 `apps/web/src/pages/FinanceMock/`：唯一参与 Subtree 同步的目录，目录内全部共享、目录外全部不共享。
- ◇ 宿主契约文件：本仓库与内部项目各保留一份副本，永不同步，两侧靠漂移检查保持一致。

## 分支与同步规程

| 分支 | 职责 |
|---|---|
| `main` | 正式开发分支，承载可独立运行的演示应用；功能改动一律通过 Pull Request 合入 |
| `sync/finance-mock` | Subtree 快照运输分支，根目录就是共享模块目录的快照；只由维护者追加快照，不是可运行项目，不接受 Pull Request |

- Pull Request 的目标分支只能是 `main`，并且只选 **Create a merge commit**。不要用 Squash and merge 或 Rebase and merge，两者都会丢掉 Subtree 合并提交与快照血缘。
- 禁止 force push；含同步合并的分支不要用 `git pull --rebase` 更新。
- 共享模块目录的导入白名单：目录内相对路径；npm 包 `react`、`antd`、`@ant-design/icons`、`@ant-design/pro-components`、`dayjs`；`@umijs/max` 的 `history`；上面三个宿主契约文件。模块需要新的宿主依赖时，先登记为契约文件再用。
- 路由约定：宿主必须提供 `/op4/workbench` 与 `/op4/vouchers`。

## 许可证

**待授权。** 本仓库目前没有许可证文件，权利人尚未完成公开发布授权。仓库内容可以公开查看，但这不等于授权：在许可证加入之前，未授予任何复制、修改、分发或再利用的权限，全部权利保留；未经权利人书面许可，请勿复制、分发或用于其他用途。

授权与许可证确定后，本节同步更新。
