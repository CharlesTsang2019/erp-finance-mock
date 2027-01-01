import type { MockRequest, MockResponse, MockRouteTable } from '../mock-data/shared/http';
import type { BizResult } from '../mock-data/shared/result';

/** 期望业务成功并取出数据 */
export function dataOf<T>(result: BizResult<T>): T {
  if (!result.ok) {
    throw new Error(`期望成功，实际失败：${result.message}`);
  }
  return result.data;
}

/** 期望业务失败并取出文案 */
export function messageOf(result: BizResult<unknown>): string {
  if (result.ok) {
    throw new Error('期望业务失败，实际成功');
  }
  return result.message;
}

/** 以假 req／res 直调路由表处理器，返回捕获 res.json 调用的 mock */
export function callRoute(
  routes: MockRouteTable,
  key: string,
  req: Partial<MockRequest> = {},
): jest.Mock {
  const json = jest.fn();
  const full: MockRequest = {
    method: '',
    path: '',
    query: {},
    body: undefined,
    params: {},
    ...req,
  };
  const res: MockResponse = { json };
  routes[key](full, res);
  return json;
}

/** 取处理器发出的信封（断言只调一次 res.json） */
export function envelope(json: jest.Mock): Record<string, unknown> {
  expect(json).toHaveBeenCalledTimes(1);
  return json.mock.calls[0][0] as Record<string, unknown>;
}

/** 字符串数组按字典序排序（不改动入参） */
export function sortedStrings(list: readonly string[]): string[] {
  return [...list].sort((a, b) => a.localeCompare(b));
}
