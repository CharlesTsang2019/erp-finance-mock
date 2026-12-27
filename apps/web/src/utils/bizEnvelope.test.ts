import { message } from 'antd';
import { errorConfig } from '../requestErrorConfig';
import { BizError, createRequestErrorHandler, ensureBizSuccess, isBizSuccess } from './bizEnvelope';

/**
 * 本地结构类型：不从 '@umijs/max' 导类型——该映射在 jest 下指向真实 .ts 源，
 * type-only 导入会被 babel 提升阶段拒绝（「导入绑定又用于类型标注」）。
 */
interface UmiResponse {
  data: unknown;
  status: number;
  statusText: string;
  headers: Record<string, unknown>;
  config: Record<string, unknown>;
}

type ResponseInterceptor = (response: UmiResponse) => UmiResponse;

jest.mock('antd', () => ({
  message: { error: jest.fn() },
}));

const notifyError = message.error as jest.Mock;

const envelope = (code?: number, text = '提示') => ({ code, message: text, data: 'd' });

/** 最小响应对象：拦截器只读 data，其余字段按 umi request 响应形状补齐 */
const responseOf = (data: unknown): UmiResponse => {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {},
  };
};

const firstInterceptor = (): ResponseInterceptor => {
  const [entry] = errorConfig.responseInterceptors ?? [];
  const interceptor = Array.isArray(entry) ? entry[0] : entry;
  if (!interceptor) {
    throw new Error('未注册响应拦截器');
  }
  return interceptor;
};

const catchFrom = (run: () => void): unknown => {
  try {
    run();
  } catch (e) {
    return e;
  }
  return undefined;
};

describe('业务信封判定（D2-01）', () => {
  it('isBizSuccess：成功集 {200, 201, 0} 全部放行', () => {
    expect(isBizSuccess(envelope(200))).toBe(true);
    expect(isBizSuccess(envelope(201))).toBe(true);
    expect(isBizSuccess(envelope(0))).toBe(true);
  });

  it('isBizSuccess：业务失败 500、未知 code、缺 code、非对象一律拒绝', () => {
    expect(isBizSuccess(envelope(500))).toBe(false);
    expect(isBizSuccess(envelope(404))).toBe(false);
    expect(isBizSuccess(envelope(-1))).toBe(false);
    expect(isBizSuccess(envelope())).toBe(false);
    expect(isBizSuccess(undefined)).toBe(false);
    expect(isBizSuccess('200')).toBe(false);
  });

  it('ensureBizSuccess：成功信封不抛异常', () => {
    expect(() => ensureBizSuccess(envelope(200))).not.toThrow();
    expect(() => ensureBizSuccess(envelope(201))).not.toThrow();
    expect(() => ensureBizSuccess(envelope(0))).not.toThrow();
  });

  it('ensureBizSuccess：500 与未知值抛 BizError，带原 code 与 message', () => {
    const caught = catchFrom(() => ensureBizSuccess(envelope(500, '凭证不平衡')));
    expect(caught).toBeInstanceOf(BizError);
    expect(caught).toMatchObject({ code: 500, message: '凭证不平衡' });
    expect(catchFrom(() => ensureBizSuccess(envelope(404)))).toBeInstanceOf(BizError);
    expect(catchFrom(() => ensureBizSuccess({}))).toMatchObject({
      message: '操作失败，请稍后重试',
    });
  });

  it('ensureBizSuccess：明确二进制文件流（Blob／ArrayBuffer）放行', () => {
    expect(() => ensureBizSuccess(new Blob(['x']))).not.toThrow();
    expect(() => ensureBizSuccess(new ArrayBuffer(4))).not.toThrow();
  });

  it('ensureBizSuccess：null、字符串、数字等非信封 JSON 一律抛 BizError', () => {
    [null, undefined, 'text', '200', 200, 123.45, true, []].forEach((bad) => {
      const caught = catchFrom(() => ensureBizSuccess(bad));
      expect(caught).toBeInstanceOf(BizError);
      expect(caught).toMatchObject({ message: '操作失败，请稍后重试' });
    });
  });
});

describe('请求错误处理器', () => {
  beforeEach(() => {
    notifyError.mockClear();
  });

  it('业务失败：提示后端 message 一次', () => {
    createRequestErrorHandler(notifyError)(new BizError(500, '当前状态不允许审核'));
    expect(notifyError).toHaveBeenCalledTimes(1);
    expect(notifyError).toHaveBeenCalledWith('当前状态不允许审核');
  });

  it('HTTP 401／500：提示并带状态码', () => {
    const handler = createRequestErrorHandler(notifyError);
    handler(Object.assign(new Error('Request failed'), { response: { status: 401 } }));
    handler(Object.assign(new Error('Request failed'), { response: { status: 500 } }));
    expect(notifyError).toHaveBeenNthCalledWith(1, '请求失败（HTTP 401），请稍后重试');
    expect(notifyError).toHaveBeenNthCalledWith(2, '请求失败（HTTP 500），请稍后重试');
  });

  it('网络错误（无响应）：提示网络异常', () => {
    createRequestErrorHandler(notifyError)(new Error('Network Error'));
    expect(notifyError).toHaveBeenCalledTimes(1);
    expect(notifyError).toHaveBeenCalledWith('网络异常，无法连接服务器，请稍后重试');
  });

  it('skipErrorHandler：不提示', () => {
    createRequestErrorHandler(notifyError)(new BizError(500, 'x'), { skipErrorHandler: true });
    expect(notifyError).not.toHaveBeenCalled();
  });
});

describe('拦截器接线（requestErrorConfig）', () => {
  beforeEach(() => {
    notifyError.mockClear();
  });

  it('成功信封（200／201／0）原样放行', () => {
    const interceptor = firstInterceptor();
    [200, 201, 0].forEach((code) => {
      const ok = responseOf(envelope(code));
      expect(interceptor(ok)).toBe(ok);
    });
  });

  it('业务失败：拦截器 reject，经错误处理器统一提示一次', () => {
    const caught = catchFrom(() => firstInterceptor()(responseOf(envelope(500, '凭证不存在'))));
    expect(caught).toBeInstanceOf(BizError);
    const errorHandler = errorConfig.errorConfig?.errorHandler;
    if (errorHandler) {
      errorHandler(caught, {});
    }
    expect(notifyError).toHaveBeenCalledTimes(1);
    expect(notifyError).toHaveBeenCalledWith('凭证不存在');
  });
});
