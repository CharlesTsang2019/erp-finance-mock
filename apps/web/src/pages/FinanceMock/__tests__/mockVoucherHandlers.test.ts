import routes from '../mock/voucher';
import { dbGet, dbReset } from '../mock-data/db';
import type { VoucherInput } from '../mock-data/types';
import { callRoute, envelope, sortedStrings } from './testHelpers';

/** 契约凭证域 9 端点（键＝「方法 路径」） */
const VOUCHER_ROUTE_KEYS = [
  'GET /api/finance/vouchers',
  'POST /api/finance/vouchers',
  'GET /api/finance/vouchers/:id',
  'PUT /api/finance/vouchers/:id',
  'DELETE /api/finance/vouchers/:id',
  'POST /api/finance/vouchers/:id/audit',
  'POST /api/finance/vouchers/:id/unaudit',
  'POST /api/finance/vouchers/:id/post',
  'POST /api/finance/vouchers/:id/reverse',
];

const BALANCED: VoucherInput = {
  period: '2026-12',
  voucherDate: '2026-12-31',
  summary: '处理器测试',
  entries: [
    { id: 'e1', subjectCode: '1001', subjectName: '库存现金', debit: 100, credit: 0 },
    { id: 'e2', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 100 },
  ],
};

const NON_LEAF: VoucherInput = {
  period: '2026-12',
  voucherDate: '2026-12-31',
  summary: '非末级',
  entries: [{ id: 'e1', subjectCode: '1002', subjectName: '银行存款', debit: 1, credit: 1 }],
};

/** 列表信封的 data（分页五字段） */
function pageOf(query: Record<string, string>): Record<string, unknown> {
  return envelope(callRoute(routes, 'GET /api/finance/vouchers', { query })).data as Record<
    string,
    unknown
  >;
}

/** 按路径 id 调状态流转端点，取返回凭证的状态 */
function statusOf(key: string, id: string): string {
  const data = envelope(callRoute(routes, key, { params: { id } })).data as { status: string };
  return data.status;
}

describe('FinanceMock 凭证域 Mock 处理器', () => {
  beforeEach(() => {
    dbReset();
  });

  it('路由表恰 9 条，键与契约端点一一对应', () => {
    expect(sortedStrings(Object.keys(routes))).toEqual(sortedStrings(VOUCHER_ROUTE_KEYS));
  });

  it('列表：只调一次 res.json，code 200＋分页五字段，默认 page 1／size 20', () => {
    const body = envelope(callRoute(routes, 'GET /api/finance/vouchers', { query: {} }));
    expect(body.code).toBe(200);
    const page = body.data as Record<string, unknown>;
    expect(sortedStrings(Object.keys(page))).toEqual(['list', 'page', 'pages', 'size', 'total']);
    expect(page.total).toBe(5);
    expect(page.page).toBe(1);
    expect(page.size).toBe(20);
  });

  it('列表：page／size／status／keyword 查询参数解析生效，size 上限 200', () => {
    const page2 = pageOf({ page: '2', size: '2' });
    expect(page2.page).toBe(2);
    expect(page2.list).toHaveLength(2);
    expect(page2.pages).toBe(3);
    expect(pageOf({ size: '999' }).size).toBe(200);
    expect(pageOf({ status: 'DRAFT' }).total).toBe(2);
    expect(pageOf({ keyword: '工资' }).total).toBe(1);
  });

  it('创建成功：code 201＋data 为新凭证（id 6、草稿）', () => {
    const body = envelope(callRoute(routes, 'POST /api/finance/vouchers', { body: BALANCED }));
    expect(body.code).toBe(201);
    const created = body.data as { id: string; status: string };
    expect(created.id).toBe('6');
    expect(created.status).toBe('DRAFT');
    expect(dbGet('vouchers')).toHaveLength(6);
  });

  it('创建业务失败：code 500＋data:null＋后端 message', () => {
    const body = envelope(callRoute(routes, 'POST /api/finance/vouchers', { body: NON_LEAF }));
    expect(body.code).toBe(500);
    expect(body.data).toBeNull();
    expect(body.message).toContain('非末级科目');
    expect(dbGet('vouchers')).toHaveLength(5);
  });

  it('单张查询／更新／删除：路径参数 id 生效', () => {
    const got = envelope(
      callRoute(routes, 'GET /api/finance/vouchers/:id', { params: { id: '3' } }),
    );
    expect((got.data as { voucherNo: string }).voucherNo).toBe('记-0003');

    const put = envelope(
      callRoute(routes, 'PUT /api/finance/vouchers/:id', {
        params: { id: '1' },
        body: { ...BALANCED, summary: '处理器改摘要' },
      }),
    );
    expect(put.code).toBe(200);
    expect(dbGet('vouchers').find((v) => v.id === '1')?.summary).toBe('处理器改摘要');

    const removed = envelope(
      callRoute(routes, 'DELETE /api/finance/vouchers/:id', { params: { id: '2' } }),
    );
    expect(removed.data).toBe(true);
    expect(dbGet('vouchers').find((v) => v.id === '2')).toBeUndefined();
  });

  it('审核／反审核／过账／红冲：路径参数生效并回写状态', () => {
    expect(statusOf('POST /api/finance/vouchers/:id/audit', '1')).toBe('APPROVED');
    expect(statusOf('POST /api/finance/vouchers/:id/unaudit', '1')).toBe('DRAFT');
    expect(statusOf('POST /api/finance/vouchers/:id/post', '3')).toBe('POSTED');
    expect(statusOf('POST /api/finance/vouchers/:id/reverse', '4')).toBe('REVERSED');
    expect(dbGet('vouchers').find((v) => v.id === '4')?.status).toBe('REVERSED');
  });

  it('处理器抛错走兜底文案：code 500＋data:null＋「演示数据服务处理失败」', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const body = envelope(callRoute(routes, 'POST /api/finance/vouchers', { body: undefined }));
    expect(body).toEqual({ code: 500, message: '演示数据服务处理失败', data: null });
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});
