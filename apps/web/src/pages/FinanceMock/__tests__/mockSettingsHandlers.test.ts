import routes from '../mock/settings';
import { dbGet, dbReset } from '../mock-data/db';
import { createVoucherTemplate } from '../mock-data/settings/voucherTemplate';
import type { SubjectInput, VoucherTemplateInput } from '../mock-data/types';
import { callRoute, envelope, sortedStrings } from './testHelpers';

/** 契约设置域 32 端点（键＝「方法 路径」） */
const SETTINGS_ROUTE_KEYS = [
  'GET /api/finance/book',
  'PUT /api/finance/book',
  'GET /api/finance/periods',
  'POST /api/finance/periods/:id/enable',
  'GET /api/finance/subjects',
  'POST /api/finance/subjects',
  'PUT /api/finance/subjects/:code',
  'DELETE /api/finance/subjects/:code',
  'PUT /api/finance/subjects/:code/seal',
  'GET /api/finance/aux-dims',
  'POST /api/finance/aux-dims',
  'PUT /api/finance/aux-dims/:id',
  'PUT /api/finance/aux-dims/:id/enabled',
  'DELETE /api/finance/aux-dims/:id',
  'GET /api/finance/partner-mappings',
  'POST /api/finance/partner-mappings',
  'PUT /api/finance/partner-mappings/:id',
  'PUT /api/finance/partner-mappings/:id/enabled',
  'DELETE /api/finance/partner-mappings/:id',
  'GET /api/finance/payment-accounts',
  'POST /api/finance/payment-accounts',
  'PUT /api/finance/payment-accounts/:id',
  'PUT /api/finance/payment-accounts/:id/enabled',
  'DELETE /api/finance/payment-accounts/:id',
  'GET /api/finance/cash-flow-items',
  'POST /api/finance/cash-flow-items',
  'PUT /api/finance/cash-flow-items/:id',
  'DELETE /api/finance/cash-flow-items/:id',
  'GET /api/finance/voucher-templates',
  'POST /api/finance/voucher-templates',
  'PUT /api/finance/voucher-templates/:id',
  'DELETE /api/finance/voucher-templates/:id',
];

const SUBJ: SubjectInput = {
  code: '1003',
  name: '其他货币资金',
  category: 'ASSET',
  direction: 'DEBIT',
  isCash: true,
  isProfitLoss: false,
  auxDimensions: [],
};

const TPL: VoucherTemplateInput = {
  code: 'TPL-HDL',
  name: '处理器测试模板',
  applicableTypes: ['AR'],
  entries: [
    {
      id: 'e1',
      direction: 'DEBIT',
      subjectCode: '1001',
      subjectName: '库存现金',
      amountExpr: '{金额}',
      demoAmount: 80,
    },
    {
      id: 'e2',
      direction: 'CREDIT',
      subjectCode: '6001',
      subjectName: '主营业务收入',
      amountExpr: '{金额}',
      demoAmount: 80,
    },
  ],
};

/** 列表端点信封的 data（分页五字段） */
function pageOf(key: string, query: Record<string, string> = {}): Record<string, unknown> {
  return envelope(callRoute(routes, key, { query })).data as Record<string, unknown>;
}

describe('FinanceMock 设置域 Mock 处理器', () => {
  beforeEach(() => {
    dbReset();
  });

  it('路由表恰 32 条，键与契约端点一一对应', () => {
    expect(sortedStrings(Object.keys(routes))).toEqual(sortedStrings(SETTINGS_ROUTE_KEYS));
  });

  it('8 个读取端点：code 200；7 个列表带分页五字段，默认 page 1／size 20', () => {
    const book = envelope(callRoute(routes, 'GET /api/finance/book', {}));
    expect(book.code).toBe(200);
    expect((book.data as Record<string, unknown>).code).toBe('DEMO');
    const lists = [
      'GET /api/finance/periods',
      'GET /api/finance/subjects',
      'GET /api/finance/aux-dims',
      'GET /api/finance/partner-mappings',
      'GET /api/finance/payment-accounts',
      'GET /api/finance/cash-flow-items',
      'GET /api/finance/voucher-templates',
    ];
    lists.forEach((key) => {
      const body = envelope(callRoute(routes, key, { query: {} }));
      expect(body.code).toBe(200);
      const page = body.data as Record<string, unknown>;
      expect(sortedStrings(Object.keys(page))).toEqual(['list', 'page', 'pages', 'size', 'total']);
      expect(page.page).toBe(1);
      expect(page.size).toBe(20);
    });
    expect(pageOf('GET /api/finance/periods').total).toBe(6);
  });

  it('6 个创建端点：code 201 且数据落库', () => {
    const creations: Array<[string, unknown]> = [
      ['POST /api/finance/subjects', SUBJ],
      ['POST /api/finance/aux-dims', { dimension: 'CUSTOMER', code: 'C004', name: '客户丁' }],
      [
        'POST /api/finance/partner-mappings',
        {
          partnerCode: 'OLD-S002',
          partnerName: '往来单位丁',
          dimension: 'SUPPLIER',
          dimItemId: 'S002',
        },
      ],
      [
        'POST /api/finance/payment-accounts',
        {
          type: 'BANK',
          name: '新账户',
          accountNo: '6222 **** **** 0009',
          currency: 'CNY',
          subjectCode: '100201',
        },
      ],
      [
        'POST /api/finance/cash-flow-items',
        { code: 'CF-11', name: '其他投资活动现金', category: 'INVESTING' },
      ],
      ['POST /api/finance/voucher-templates', TPL],
    ];
    creations.forEach(([key, body]) => {
      const res = envelope(callRoute(routes, key, { body }));
      expect(res.code).toBe(201);
      expect(res.data).not.toBeNull();
    });
    expect(pageOf('GET /api/finance/subjects', { page: '1', size: '200' }).total).toBe(22);
    expect(pageOf('GET /api/finance/voucher-templates').total).toBe(5);
    expect(dbGet('payAccounts').at(-1)?.id).toBe('PAY-005');
  });

  it('更新端点（含账套）读请求体生效：code 200', () => {
    const updates: Array<[string, Record<string, string>, unknown]> = [
      ['PUT /api/finance/book', {}, { name: '演示公司（改）' }],
      [
        'PUT /api/finance/subjects/:code',
        { code: '1001' },
        {
          code: '1001',
          name: '库存现金（改）',
          category: 'ASSET',
          direction: 'DEBIT',
          isCash: false,
          isProfitLoss: false,
          auxDimensions: [],
        },
      ],
      [
        'PUT /api/finance/aux-dims/:id',
        { id: 'C001' },
        { dimension: 'CUSTOMER', code: 'C001', name: '客户甲（改）' },
      ],
      [
        'PUT /api/finance/partner-mappings/:id',
        { id: 'M001' },
        {
          partnerCode: 'OLD-C001',
          partnerName: '往来单位甲（改）',
          dimension: 'CUSTOMER',
          dimItemId: 'C001',
        },
      ],
      [
        'PUT /api/finance/payment-accounts/:id',
        { id: 'PAY-001' },
        { type: 'CASH', name: '现金（改）', currency: 'CNY' },
      ],
      [
        'PUT /api/finance/cash-flow-items/:id',
        { id: 'CF-01' },
        { code: 'CF-01', name: '销售商品收现（改）', category: 'OPERATION' },
      ],
      [
        'PUT /api/finance/voucher-templates/:id',
        { id: 'TPL-AR' },
        { ...TPL, id: 'TPL-AR', code: 'TPL-AR', name: '应收单生成凭证（改）' },
      ],
    ];
    updates.forEach(([key, params, body]) => {
      const res = envelope(callRoute(routes, key, { params, body }));
      expect(res.code).toBe(200);
      expect(res.data).not.toBeNull();
    });
    expect(
      (envelope(callRoute(routes, 'GET /api/finance/book', {})).data as { name: string }).name,
    ).toBe('演示公司（改）');
  });

  it('启停与封存端点读 body：enabled／sealed 改值生效', () => {
    const off = envelope(
      callRoute(routes, 'PUT /api/finance/aux-dims/:id/enabled', {
        params: { id: 'C001' },
        body: { enabled: false },
      }),
    );
    expect(off.code).toBe(200);
    expect((off.data as { enabled: boolean }).enabled).toBe(false);
    const payOff = envelope(
      callRoute(routes, 'PUT /api/finance/payment-accounts/:id/enabled', {
        params: { id: 'PAY-002' },
        body: { enabled: false },
      }),
    );
    expect((payOff.data as { enabled: boolean }).enabled).toBe(false);
    const mapOff = envelope(
      callRoute(routes, 'PUT /api/finance/partner-mappings/:id/enabled', {
        params: { id: 'M001' },
        body: { enabled: false },
      }),
    );
    expect((mapOff.data as { enabled: boolean }).enabled).toBe(false);
    const sealed = envelope(
      callRoute(routes, 'PUT /api/finance/subjects/:code/seal', {
        params: { code: '1001' },
        body: { sealed: true },
      }),
    );
    expect((sealed.data as { sealed: boolean }).sealed).toBe(true);
  });

  it('enablePeriod 读路径参数：未启用可启用、已启用返回业务失败', () => {
    const ok = envelope(
      callRoute(routes, 'POST /api/finance/periods/:id/enable', { params: { id: '2027-01' } }),
    );
    expect(ok.code).toBe(200);
    expect((ok.data as { status: string }).status).toBe('ENABLED');
    const again = envelope(
      callRoute(routes, 'POST /api/finance/periods/:id/enable', { params: { id: '2027-01' } }),
    );
    expect(again.code).toBe(500);
    expect(again.data).toBeNull();
    expect(pageOf('GET /api/finance/periods').list).not.toContain(
      expect.objectContaining({ id: '2026-12', status: 'ENABLED' }),
    );
  });

  it('删除端点：code 200＋data true，未引用记录可删', () => {
    createVoucherTemplate(TPL);
    // 先造一条无引用末级科目（140301 的上级 1403 存在且未封存）
    envelope(
      callRoute(routes, 'POST /api/finance/subjects', {
        body: { ...SUBJ, code: '140301', name: '甲材料' },
      }),
    );
    const deletes: Array<[string, Record<string, string>]> = [
      ['DELETE /api/finance/subjects/:code', { code: '140301' }],
      ['DELETE /api/finance/aux-dims/:id', { id: 'P002' }],
      ['DELETE /api/finance/partner-mappings/:id', { id: 'M003' }],
      ['DELETE /api/finance/payment-accounts/:id', { id: 'PAY-004' }],
      ['DELETE /api/finance/cash-flow-items/:id', { id: 'CF-10' }],
      ['DELETE /api/finance/voucher-templates/:id', { id: 'TPL-HDL' }],
    ];
    deletes.forEach(([key, params]) => {
      const res = envelope(callRoute(routes, key, { params }));
      expect(res.code).toBe(200);
      expect(res.data).toBe(true);
    });
  });

  it('业务失败信封：code 500＋data:null＋后端 message', () => {
    const failures: Array<[string, Record<string, string> | undefined, unknown, string]> = [
      // 重复编码：POST subjects 用种子已有编码
      ['POST /api/finance/subjects', undefined, { ...SUBJ, code: '1001' }, '已存在'],
      // 启用已启用期间
      ['POST /api/finance/periods/:id/enable', { id: '2026-12' }, undefined, '未启用'],
      // 删除被凭证使用的科目
      ['DELETE /api/finance/subjects/:code', { code: '1122' }, undefined, '封存'],
      // 删除被对照引用的档案
      ['DELETE /api/finance/aux-dims/:id', { id: 'C001' }, undefined, '停用'],
      // 编辑时维度不可改
      [
        'PUT /api/finance/aux-dims/:id',
        { id: 'C001' },
        { dimension: 'SUPPLIER', code: 'C001', name: '客户甲' },
        '维度不可修改',
      ],
    ];
    failures.forEach(([key, params, body, word]) => {
      const res = envelope(callRoute(routes, key, { params, body }));
      expect(res.code).toBe(500);
      expect(res.data).toBeNull();
      expect(res.message).toContain(word);
    });
  });

  it('sealed=false 查询解析：只取未封存科目', () => {
    envelope(
      callRoute(routes, 'PUT /api/finance/subjects/:code/seal', {
        params: { code: '1002' },
        body: { sealed: true },
      }),
    );
    expect(pageOf('GET /api/finance/subjects', { sealed: 'true' }).total).toBe(1);
    expect(pageOf('GET /api/finance/subjects', { sealed: 'false' }).total).toBe(20);
    expect(pageOf('GET /api/finance/subjects', { sealed: '' }).total).toBe(21);
  });

  it('处理器抛错走兜底文案：code 500＋data:null＋「演示数据服务处理失败」', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const body = envelope(callRoute(routes, 'POST /api/finance/subjects', { body: undefined }));
    expect(body).toEqual({ code: 500, message: '演示数据服务处理失败', data: null });
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});
