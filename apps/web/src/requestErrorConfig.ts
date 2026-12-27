import { message } from 'antd';
import { createRequestErrorHandler, ensureBizSuccess } from './utils/bizEnvelope';

export { isBizSuccess } from './utils/bizEnvelope';

/**
 * umi 的拦截器签名不从 '@umijs/max' 导入：jest 的 babel 变换链路拒绝
 * 「导入绑定用于类型标注」（type-only 导入也在内，见 utils/bizEnvelope.test.ts 头注）。
 * 这里用本地 any 签名，与 app.tsx 展开进 @umijs/max RequestConfig 的结构双向互通。
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type ResponseInterceptorLike = (response: any) => any;

interface RequestRuntimeConfig {
  responseInterceptors?: ResponseInterceptorLike[];
  errorConfig?: {
    errorHandler?: (error: unknown, opts?: { skipErrorHandler?: boolean }) => void;
  };
}

/**
 * 响应拦截器：业务信封 code ∉ {200, 201, 0} 即抛 BizError，交错误处理器统一提示。
 * 这里是全仓唯一的成功判定点——经 request resolve 的响应必为成功信封，页面不再判 code。
 */
const responseInterceptors: ResponseInterceptorLike[] = [
  (response) => {
    ensureBizSuccess(response.data);
    return response;
  },
];

/** request 运行时配置（由 src/app.tsx 的 request 导出接入） */
export const errorConfig: RequestRuntimeConfig = {
  responseInterceptors,
  errorConfig: {
    errorHandler: createRequestErrorHandler((text) => message.error(text)),
  },
};
