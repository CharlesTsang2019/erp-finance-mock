import { dbGet, dbReset } from '../mock-data/db';
import { sealSubject } from '../mock-data/settings/subject';
import {
  createVoucherTemplate,
  deleteVoucherTemplate,
  demoCreditTotal,
  demoDebitTotal,
  listVoucherTemplates,
  updateVoucherTemplate,
} from '../mock-data/settings/voucherTemplate';
import type {
  MockTemplateEntry,
  MockVoucherTemplate,
  VoucherTemplateInput,
} from '../mock-data/types';
import { dataOf, messageOf } from './testHelpers';

function entry(partial: Partial<MockTemplateEntry> & { id: string }): MockTemplateEntry {
  return {
    direction: 'DEBIT',
    subjectCode: '1001',
    subjectName: '库存现金',
    amountExpr: '{金额}',
    demoAmount: 100,
    ...partial,
  };
}

function input(partial: Partial<VoucherTemplateInput>): VoucherTemplateInput {
  return {
    code: 'TPL-TEST',
    name: '测试模板',
    applicableTypes: ['AR'],
    entries: [
      entry({ id: '1', direction: 'DEBIT', subjectCode: '1001', demoAmount: 100 }),
      entry({ id: '2', direction: 'CREDIT', subjectCode: '6001', demoAmount: 100 }),
    ],
    ...partial,
  };
}

describe('FinanceMock voucherTemplateRepository（P-09）', () => {
  beforeEach(() => {
    dbReset();
  });

  describe('种子模板', () => {
    it('四张默认模板（应收/应付/收款/付款），试算全部平衡', () => {
      const list = dataOf(listVoucherTemplates()).list;
      expect(list.map((t) => t.code)).toEqual(['TPL-AP', 'TPL-AR', 'TPL-PAY', 'TPL-RCP']);
      list.forEach((t: MockVoucherTemplate) => {
        expect(t.applicableTypes.length).toBeGreaterThan(0);
        expect(demoDebitTotal(t.entries)).toBe(demoCreditTotal(t.entries));
        expect(demoDebitTotal(t.entries)).toBeGreaterThan(0);
      });
    });

    it('applicableTypes 约定：AR/AP/RECEIPT/PAYMENT 各一张', () => {
      expect(
        dataOf(listVoucherTemplates({ applicableType: 'AR' })).list.map((t) => t.code),
      ).toEqual(['TPL-AR']);
      expect(
        dataOf(listVoucherTemplates({ applicableType: 'PAYMENT' })).list.map((t) => t.code),
      ).toEqual(['TPL-PAY']);
    });

    it('关键字过滤与按编码查详情', () => {
      expect(dataOf(listVoucherTemplates({ keyword: '应收' })).list.map((t) => t.code)).toEqual([
        'TPL-AR',
      ]);
      // 详情端点不进契约：按 id 直查内存集合核对详情语义
      expect(dbGet('voucherTemplates').find((t) => t.id === 'TPL-AR')?.name).toBe('应收单生成凭证');
      expect(dbGet('voucherTemplates').find((t) => t.id === 'NOPE')).toBeUndefined();
    });
  });

  describe('保存校验（试算不平不能保存）', () => {
    it('样例借贷不平返回业务失败', () => {
      const res = createVoucherTemplate(
        input({
          entries: [
            entry({ id: '1', direction: 'DEBIT', demoAmount: 100 }),
            entry({ id: '2', direction: 'CREDIT', demoAmount: 90 }),
          ],
        }),
      );
      expect(res.ok).toBe(false);
      expect(messageOf(res)).toContain('试算');
    });

    it('科目缺失/科目不存在/缺金额公式/缺适用类型/缺分录都拦截', () => {
      const noSubject = createVoucherTemplate(
        input({ entries: [entry({ id: '1', subjectCode: '' }), entry({ id: '2' })] }),
      );
      expect(noSubject.ok).toBe(false);
      const ghostSubject = createVoucherTemplate(
        input({
          entries: [
            entry({ id: '1', subjectCode: '9999', demoAmount: 100 }),
            entry({ id: '2', subjectCode: '1001', demoAmount: 100 }),
          ],
        }),
      );
      expect(ghostSubject.ok).toBe(false);
      const noExpr = createVoucherTemplate(
        input({
          entries: [
            entry({ id: '1', amountExpr: '' }),
            entry({ id: '2', demoAmount: 100, subjectCode: '6001', amountExpr: '{x}' }),
          ],
        }),
      );
      expect(noExpr.ok).toBe(false);
      const noType = createVoucherTemplate(input({ applicableTypes: [] }));
      expect(noType.ok).toBe(false);
      const noEntries = createVoucherTemplate(input({ entries: [] }));
      expect(noEntries.ok).toBe(false);
    });

    it('父级科目与封存科目不能用于模板分录（仓库层强制）', () => {
      const parent = createVoucherTemplate(
        input({
          entries: [
            entry({ id: '1', direction: 'DEBIT', subjectCode: '1002', demoAmount: 100 }),
            entry({ id: '2', direction: 'CREDIT', subjectCode: '6001', demoAmount: 100 }),
          ],
        }),
      );
      expect(parent.ok).toBe(false);
      expect(messageOf(parent)).toContain('非末级');
      sealSubject('1001', true);
      const sealed = createVoucherTemplate(
        input({
          entries: [
            entry({ id: '1', direction: 'DEBIT', subjectCode: '1001', demoAmount: 100 }),
            entry({ id: '2', direction: 'CREDIT', subjectCode: '6001', demoAmount: 100 }),
          ],
        }),
      );
      expect(sealed.ok).toBe(false);
      expect(messageOf(sealed)).toContain('已封存');
    });

    it('样例金额必须非负', () => {
      const negative = createVoucherTemplate(
        input({
          entries: [
            entry({ id: '1', direction: 'DEBIT', demoAmount: -100 }),
            entry({ id: '2', direction: 'CREDIT', demoAmount: -100 }),
          ],
        }),
      );
      expect(negative.ok).toBe(false);
      expect(messageOf(negative)).toContain('大于等于 0');
    });

    it('合法模板创建成功：冗余名回填、编码唯一', () => {
      const created = createVoucherTemplate(
        input({
          code: 'TPL-NEW',
          entries: [
            entry({ id: '1', direction: 'DEBIT', subjectCode: '1001', demoAmount: 50 }),
            entry({ id: '2', direction: 'CREDIT', subjectCode: '6001', demoAmount: 50 }),
          ],
        }),
      );
      expect(created.ok).toBe(true);
      expect(dataOf(created).entries.find((e) => e.subjectCode === '1001')?.subjectName).toBe(
        '库存现金',
      );
      const dup = createVoucherTemplate(input({ code: 'TPL-NEW' }));
      expect(dup.ok).toBe(false);
    });

    it('编辑模板：更新生效，编码不可与他人重复', () => {
      const updated = updateVoucherTemplate(
        'TPL-RCP',
        input({ id: 'TPL-RCP', code: 'TPL-RCP', name: '收款单生成凭证（改）' }),
      );
      expect(updated.ok).toBe(true);
      expect(dbGet('voucherTemplates').find((t) => t.id === 'TPL-RCP')?.name).toBe(
        '收款单生成凭证（改）',
      );
      const conflict = updateVoucherTemplate(
        'TPL-RCP',
        input({ id: 'TPL-RCP', code: 'TPL-AR', name: '改别人编码' }),
      );
      expect(conflict.ok).toBe(false);
    });

    it('删除模板生效', () => {
      const created = createVoucherTemplate(input({ code: 'TPL-DEL' }));
      const deleted = deleteVoucherTemplate(dataOf(created).id);
      expect(deleted.ok).toBe(true);
      expect(dataOf(listVoucherTemplates()).list).toHaveLength(4);
    });
  });
});
