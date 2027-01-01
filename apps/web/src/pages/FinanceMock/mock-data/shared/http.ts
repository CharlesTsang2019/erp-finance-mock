import type { BizResult } from './result';

/**
 * 层③ 处理器用的最小结构类型：mock 文件由 dev server 的 Node 进程加载，
 * 前缀内不能引 express 类型，也不能用 @/ 别名——只声明处理器实际用到的成员。
 */
export interface MockRequest {
  method: string;
  path: string;
  query: Record<string, string | string[] | undefined>;
  body: unknown;
  params: Record<string, string>;
}

export interface MockResponse {
  json(body: unknown): void;
}

export type MockHandler = (req: MockRequest, res: MockResponse) => void;

/** 路由表：键＝「方法 路径」（路径占位用 :id 形态），值＝处理器 */
export interface MockRouteTable {
  [methodAndPath: string]: MockHandler;
}

type Query = MockRequest['query'];

/** 字符串查询参数（空串按缺省处理） */
export function str(query: Query, name: string): string | undefined {
  const value = query[name];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/** 正整数查询参数：非法或越界回落到 fallback，max 为上限 */
export function int(query: Query, name: string, fallback: number, max?: number): number {
  const value = Number(str(query, name));
  let result = Number.isInteger(value) && value >= 1 ? value : fallback;
  if (max !== undefined) {
    result = Math.min(result, max);
  }
  return result;
}

/** 布尔查询参数（只认字面量 true／false） */
export function bool(query: Query, name: string): boolean | undefined {
  const value = str(query, name);
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return undefined;
}

/**
 * 组装业务信封并发送：HTTP 恒 200；成功 code 取 successCode（创建类传 201），失败 code 500＋data:null。
 * 处理器抛错由这里兜底（平台不捕获异步异常），返回通用失败信封。
 */
export function reply(res: MockResponse, run: () => BizResult<unknown>, successCode = 200): void {
  try {
    const result = run();
    res.json(
      result.ok
        ? { code: successCode, message: 'ok', data: result.data }
        : { code: 500, message: result.message, data: null },
    );
  } catch (error) {
    console.error('[finance-mock] handler failed', error);
    res.json({ code: 500, message: '演示数据服务处理失败', data: null });
  }
}
