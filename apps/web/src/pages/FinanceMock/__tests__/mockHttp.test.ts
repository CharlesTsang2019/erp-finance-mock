import { bool, int, reply, str } from '../mock-data/shared/http';
import type { MockResponse } from '../mock-data/shared/http';

/** 以假 res 调 reply，断言只发一次信封并取出信封体 */
function send(
  run: () => { ok: true; data: unknown } | { ok: false; message: string },
  code?: number,
) {
  const json = jest.fn();
  const res: MockResponse = { json };
  if (code === undefined) {
    reply(res, run);
  } else {
    reply(res, run, code);
  }
  expect(json).toHaveBeenCalledTimes(1);
  return json.mock.calls[0][0];
}

describe('FinanceMock Mock 处理器工具（http）', () => {
  describe('str', () => {
    it('字符串原样返回；缺失、空串、数组按缺省处理', () => {
      expect(str({ a: 'x' }, 'a')).toBe('x');
      expect(str({}, 'a')).toBeUndefined();
      expect(str({ a: '' }, 'a')).toBeUndefined();
      expect(str({ a: ['x'] }, 'a')).toBeUndefined();
    });
  });

  describe('int', () => {
    it('正整数原样返回；非法、零、负数、小数回落 fallback；超过 max 截到 max', () => {
      expect(int({ n: '3' }, 'n', 1)).toBe(3);
      expect(int({}, 'n', 7)).toBe(7);
      expect(int({ n: 'abc' }, 'n', 7)).toBe(7);
      expect(int({ n: '0' }, 'n', 7)).toBe(7);
      expect(int({ n: '-2' }, 'n', 7)).toBe(7);
      expect(int({ n: '2.5' }, 'n', 7)).toBe(7);
      expect(int({ n: '999' }, 'n', 20, 200)).toBe(200);
      expect(int({ n: '1e3' }, 'n', 20, 200)).toBe(200);
    });
  });

  describe('bool', () => {
    it('只认字面量 true／false，其余缺省', () => {
      expect(bool({ s: 'true' }, 's')).toBe(true);
      expect(bool({ s: 'false' }, 's')).toBe(false);
      expect(bool({ s: '1' }, 's')).toBeUndefined();
      expect(bool({}, 's')).toBeUndefined();
    });
  });

  describe('reply', () => {
    it('成功默认 code 200；传 successCode 201 则 201', () => {
      expect(send(() => ({ ok: true, data: 1 }))).toEqual({ code: 200, message: 'ok', data: 1 });
      expect(send(() => ({ ok: true, data: 1 }), 201)).toEqual({
        code: 201,
        message: 'ok',
        data: 1,
      });
    });

    it('业务失败 code 500＋data:null＋后端 message', () => {
      expect(send(() => ({ ok: false, message: '后端文案' }))).toEqual({
        code: 500,
        message: '后端文案',
        data: null,
      });
    });

    it('run 抛错走兜底：code 500＋通用文案，并 console.error', () => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      const body = send(() => {
        throw new Error('boom');
      });
      expect(body).toEqual({ code: 500, message: '演示数据服务处理失败', data: null });
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockRestore();
    });
  });
});
