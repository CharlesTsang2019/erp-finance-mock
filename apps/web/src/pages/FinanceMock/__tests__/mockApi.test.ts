import { isBizSuccess } from '../services/mockApi';
import type { ApiRes } from '../services/types';

function envelope(code: number): ApiRes<string> {
  return { code, message: 'msg', data: 'd' };
}

describe('FinanceMock mockApi（D2-01 统一成功判定）', () => {
  it('isBizSuccess：成功集 {200, 201, 0} 全部放行', () => {
    expect(isBizSuccess(envelope(200))).toBe(true);
    expect(isBizSuccess(envelope(201))).toBe(true);
    expect(isBizSuccess(envelope(0))).toBe(true);
  });

  it('isBizSuccess：业务失败 500 与未知 code 一律拒绝', () => {
    expect(isBizSuccess(envelope(500))).toBe(false);
    expect(isBizSuccess(envelope(404))).toBe(false);
    expect(isBizSuccess(envelope(-1))).toBe(false);
  });
});
