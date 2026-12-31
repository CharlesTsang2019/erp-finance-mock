import { resolve } from 'path';
import { defineConfig } from '@umijs/max';
import routes from './routes';

export default defineConfig({
  hash: true,
  routes,
  title: 'ERP Finance Mock',
  layout: { locale: false },
  locale: { default: 'zh-CN', antd: true },
  antd: {},
  initialState: {},
  // layout 运行时依赖 plugin-model（useModel('@@initialState')），必须一并开启
  model: {},
  mfsu: { strategy: 'normal' },
  jsMinifier: 'esbuild',
  // esbuild 压缩时给每个 chunk 包 IIFE，避免 helper 名跨 chunk 冲突（Umi 的 esbuildHelperChecker 强制要求）
  esbuildMinifyIIFE: true,
  jsMinifierOptions: { drop: ['console', 'debugger'] },
  // 请求底座：提供 request 方法；成功判定与失败提示统一在 src/requestErrorConfig.ts
  request: {},
  // Mock 处理器：层③位于共享前缀内，须显式纳入扫描（默认只扫 mock/**）；dev 下默认启用，MOCK=none 关闭
  mock: { include: ['src/pages/FinanceMock/mock/**/*.ts'] },
  // 接口契约生成链路：pnpm openapi 按契约重新生成 src/services/finance/（生成物勿手改）
  // umi 4.6.82 不再按 package.json 自动发现插件，max preset 也不内置 openapi——须显式注册
  plugins: ['@umijs/max-plugin-openapi'],
  openAPI: [
    {
      requestLibPath: "import { request } from '@umijs/max'",
      schemaPath: resolve(__dirname, '../src/pages/FinanceMock/contract/finance-openapi.json'),
      namespace: 'FinanceAPI',
      mock: false,
      projectName: 'finance',
    },
  ],
});
