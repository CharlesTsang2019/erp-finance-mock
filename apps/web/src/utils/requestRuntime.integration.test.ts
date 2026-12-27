import { request } from '@umijs/max';
import { createPluginManager } from '@@/core/plugin';
import { message } from 'antd';
import { BizError } from './bizEnvelope';

/**
 * 请求运行时集成验证：走真实的 umi request 运行时（axios 实例），
 * 拦截器与错误处理器来自 src/app.tsx 的 request 导出（经 .umi-test 的
 * 插件管理器应用运行时配置），非测试内自建管道。
 * 网络层用 axios 自定义 adapter 承载（jsdom 下直连本地 HTTP 有 CORS 限制），
 * 请求仍完整经过 axios 请求／响应拦截器与 umi request 包装层的错误处理；
 * 真实网络链路由 dev 冒烟、/verify 与页面手测覆盖。
 */

jest.mock('antd', () => ({ message: { error: jest.fn() } }));

const notifyError = message.error as jest.Mock;

/** axios 0.27 响应与适配器的本地结构类型（不从 axios 导类型：非声明依赖＋jest 链路限制） */
interface AxiosResponseLike {
  data: unknown;
  status: number;
  statusText: string;
  headers: unknown;
  config: unknown;
}

type AxiosAdapterLike = (config: object) => Promise<AxiosResponseLike>;

interface EnvelopeLike {
  code?: number;
  message?: string;
  data?: unknown;
}

type AdapterRoute = { status?: number; body: unknown };

/** axios 适配器：按路径返回预设响应；JSON body 以字符串承载，走 axios 默认解析 */
const adapterFor =
  (route: AdapterRoute): AxiosAdapterLike =>
  async (config) => ({
    data:
      typeof route.body === 'string' || route.body instanceof Blob
        ? route.body
        : JSON.stringify(route.body),
    status: route.status ?? 200,
    statusText: route.status === 200 ? 'OK' : 'Internal Server Error',
    headers: { 'content-type': 'application/json' },
    config,
  });

/**
 * 集成测试用宽松 request 句柄：umi 运行时包装层的 opts 实为 any（见 .umi-test
 * plugin-request/request.ts），而 '@umijs/max' 的声明重载不接受 adapter 等测试
 * 字段，此处按运行时真实签名收口一次，测试内统一走该句柄。
 */
const rawRequest = request as unknown as <T>(
  url: string,
  opts?: {
    method?: string;
    responseType?: 'blob';
    adapter?: AxiosAdapterLike;
  },
) => Promise<T>;

beforeAll(() => {
  createPluginManager();
});

beforeEach(() => {
  notifyError.mockClear();
});

describe('请求运行时集成（真实 axios＋umi request 包装层）', () => {
  it('成功信封（code 200）resolve，且不触发失败提示', async () => {
    const res = await rawRequest<EnvelopeLike>('/api/finance/ok', {
      method: 'GET',
      adapter: adapterFor({ body: { code: 200, message: '成功', data: { ok: 1 } } }),
    });
    expect(res.code).toBe(200);
    expect(notifyError).not.toHaveBeenCalled();
  });

  it('创建成功信封（code 201）resolve', async () => {
    const res = await rawRequest<EnvelopeLike>('/api/finance/create', {
      method: 'POST',
      adapter: adapterFor({ body: { code: 201, message: '创建成功', data: null } }),
    });
    expect(res.code).toBe(201);
    expect(notifyError).not.toHaveBeenCalled();
  });

  it('业务失败信封（code 500）：reject BizError，统一提示后端 message 恰一次', async () => {
    const failRoute = { body: { code: 500, message: '余额不足', data: null } };
    await expect(
      rawRequest<EnvelopeLike>('/api/finance/fail', {
        method: 'GET',
        adapter: adapterFor(failRoute),
      }),
    ).rejects.toMatchObject({ code: 500, message: '余额不足' });
    await expect(
      rawRequest<EnvelopeLike>('/api/finance/fail2', {
        method: 'GET',
        adapter: adapterFor(failRoute),
      }),
    ).rejects.toBeInstanceOf(BizError);
    expect(notifyError).toHaveBeenCalledTimes(2);
    expect(notifyError).toHaveBeenNthCalledWith(1, '余额不足');
    expect(notifyError).toHaveBeenNthCalledWith(2, '余额不足');
  });

  it('非信封 JSON（null／字符串体）经真实管道同样 reject 并默认提示', async () => {
    await expect(
      rawRequest<EnvelopeLike>('/api/finance/null-body', {
        method: 'GET',
        adapter: adapterFor({ body: 'null' }),
      }),
    ).rejects.toBeInstanceOf(BizError);
    await expect(
      rawRequest<EnvelopeLike>('/api/finance/text-body', {
        method: 'GET',
        adapter: adapterFor({ body: '"just-text"' }),
      }),
    ).rejects.toBeInstanceOf(BizError);
    expect(notifyError).toHaveBeenCalledTimes(2);
    expect(notifyError).toHaveBeenNthCalledWith(1, '操作失败，请稍后重试');
    expect(notifyError).toHaveBeenNthCalledWith(2, '操作失败，请稍后重试');
  });

  it('HTTP 500：reject 并提示带状态码', async () => {
    // axios 0.27 的 HTTP 状态校验（settle）在真实适配器内完成；自定义 adapter
    // 模拟 HTTP 失败须以携带 response 的 reject 走 onAdapterRejection 分支
    await expect(
      rawRequest<EnvelopeLike>('/api/finance/http500', {
        method: 'GET',
        adapter: async (config): Promise<AxiosResponseLike> => {
          const response: AxiosResponseLike = {
            data: JSON.stringify({ code: 500, message: '服务器繁忙', data: null }),
            status: 500,
            statusText: 'Internal Server Error',
            headers: { 'content-type': 'application/json' },
            config,
          };
          const error = new Error('Request failed with status code 500') as Error & {
            response?: AxiosResponseLike;
          };
          error.response = response;
          throw error;
        },
      }),
    ).rejects.toBeInstanceOf(Error);
    expect(notifyError).toHaveBeenCalledTimes(1);
    expect(notifyError).toHaveBeenCalledWith('请求失败（HTTP 500），请稍后重试');
  });

  it('二进制文件流（responseType blob）：放行 resolve', async () => {
    const blob = new Blob(['binary'], { type: 'application/octet-stream' });
    const res = await rawRequest<Blob>('/api/finance/export', {
      method: 'GET',
      responseType: 'blob',
      adapter: adapterFor({ body: blob }),
    });
    expect(res).toBeInstanceOf(Blob);
    expect(notifyError).not.toHaveBeenCalled();
  });

  it('网络异常（适配器抛无响应错误）：提示网络异常', async () => {
    await expect(
      rawRequest<EnvelopeLike>('/api/finance/network', {
        method: 'GET',
        adapter: async (): Promise<AxiosResponseLike> => {
          throw new Error('Network Error');
        },
      }),
    ).rejects.toBeInstanceOf(Error);
    expect(notifyError).toHaveBeenCalledTimes(1);
    expect(notifyError).toHaveBeenCalledWith('网络异常，无法连接服务器，请稍后重试');
  });
});
