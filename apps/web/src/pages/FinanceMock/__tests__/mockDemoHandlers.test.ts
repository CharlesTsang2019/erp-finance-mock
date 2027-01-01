import routes from '../mock/demo';
import { FIN_MOCK_KEYS, FIN_MOCK_NS, dbGet, dbReset, dbSet } from '../mock-data/db';
import { callRoute, envelope, sortedStrings } from './testHelpers';

describe('FinanceMock 演示数据 Mock 处理器', () => {
  beforeEach(() => {
    dbReset();
  });

  it('路由表恰 3 条（重置／导出／导入）', () => {
    expect(sortedStrings(Object.keys(routes))).toEqual(
      sortedStrings([
        'POST /api/finance/demo/reset',
        'GET /api/finance/demo/export',
        'POST /api/finance/demo/import',
      ]),
    );
  });

  it('重置：code 200＋data true，内存回种子', () => {
    dbSet('vouchers', []);
    expect(envelope(callRoute(routes, 'POST /api/finance/demo/reset'))).toEqual({
      code: 200,
      message: 'ok',
      data: true,
    });
    expect(dbGet('vouchers')).toHaveLength(5);
  });

  it('导出：code 200，data 含种子版本标记与集合键', () => {
    const body = envelope(callRoute(routes, 'GET /api/finance/demo/export'));
    expect(body.code).toBe(200);
    const snapshot = body.data as Record<string, unknown>;
    expect(snapshot[FIN_MOCK_KEYS.seedVersion]).toBe(2);
    expect(`${FIN_MOCK_NS}vouchers` in snapshot).toBe(true);
  });

  it('导入非法 JSON：code 500＋data:null＋后端 message，现有数据不变', () => {
    const body = envelope(
      callRoute(routes, 'POST /api/finance/demo/import', { body: { content: 'not json' } }),
    );
    expect(body.code).toBe(500);
    expect(body.data).toBeNull();
    expect(body.message).toBe('备份文件不是合法 JSON');
    expect(dbGet('vouchers')).toHaveLength(5);
  });

  it('导入合法备份：code 200，整包替换', () => {
    const content = JSON.stringify({
      [FIN_MOCK_KEYS.seedVersion]: 1,
      [`${FIN_MOCK_NS}vouchers`]: [{ id: 'imported' }],
    });
    const body = envelope(
      callRoute(routes, 'POST /api/finance/demo/import', { body: { content } }),
    );
    expect(body.data).toBe(true);
    expect(dbGet('vouchers')).toEqual([{ id: 'imported' }]);
  });

  it('缺 content 视为空串：按非法 JSON 拒绝', () => {
    const body = envelope(callRoute(routes, 'POST /api/finance/demo/import', { body: {} }));
    expect(body.code).toBe(500);
    expect(body.message).toBe('备份文件不是合法 JSON');
  });

  it('导入集合形状非法：code 500＋data:null＋message，现有数据不变', () => {
    dbSet('vouchers', dbGet('vouchers').slice(0, 1));
    const content = JSON.stringify({
      [FIN_MOCK_KEYS.seedVersion]: 2,
      [`${FIN_MOCK_NS}vouchers`]: { id: 'broken' },
    });
    const body = envelope(
      callRoute(routes, 'POST /api/finance/demo/import', { body: { content } }),
    );
    expect(body).toEqual({
      code: 500,
      message: '备份文件数据格式不正确（finMock.vouchers 应为数组）',
      data: null,
    });
    expect(dbGet('vouchers')).toHaveLength(1);
  });
});
