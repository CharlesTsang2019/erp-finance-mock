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
});
