import { sealSubject } from '../services/subjectApi';
import {
  demoCreditTotal,
  demoDebitTotal,
  deleteTemplate,
  getTemplate,
  listTemplates,
  saveTemplate,
} from '../services/voucherTemplateApi';
import type {
  MockTemplateEntry,
  MockVoucherTemplate,
  VoucherTemplateInput,
} from '../services/types';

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

describe('FinanceMock voucherTemplateApi（P-09）', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('种子模板', () => {
    it('四张默认模板（应收/应付/收款/付款），试算全部平衡', async () => {
      const res = await listTemplates();
      expect(res.data.map((t) => t.code)).toEqual(['TPL-AP', 'TPL-AR', 'TPL-PAY', 'TPL-RCP']);
      res.data.forEach((t: MockVoucherTemplate) => {
        expect(t.applicableTypes.length).toBeGreaterThan(0);
        expect(demoDebitTotal(t.entries)).toBe(demoCreditTotal(t.entries));
        expect(demoDebitTotal(t.entries)).toBeGreaterThan(0);
      });
    });

    it('applicableTypes 约定：AR/AP/RECEIPT/PAYMENT 各一张', async () => {
      expect((await listTemplates({ applicableType: 'AR' })).data.map((t) => t.code)).toEqual([
        'TPL-AR',
      ]);
      expect((await listTemplates({ applicableType: 'PAYMENT' })).data.map((t) => t.code)).toEqual([
        'TPL-PAY',
      ]);
    });

    it('关键字过滤与详情查询', async () => {
      expect((await listTemplates({ keyword: '应收' })).data.map((t) => t.code)).toEqual([
        'TPL-AR',
      ]);
      const hit = await getTemplate('TPL-AR');
      expect(hit.data?.name).toBe('应收单生成凭证');
      expect((await getTemplate('NOPE')).data).toBeUndefined();
    });
  });

  describe('保存校验（需求 v1 §4.3：试算不平不能保存）', () => {
    it('样例借贷不平返回业务失败', async () => {
      const res = await saveTemplate(
        input({
          entries: [
            entry({ id: '1', direction: 'DEBIT', demoAmount: 100 }),
            entry({ id: '2', direction: 'CREDIT', demoAmount: 90 }),
          ],
        }),
      );
      expect(res.code).toBe(500);
      expect(res.message).toContain('试算');
    });

    it('科目缺失/科目不存在/缺金额公式/缺适用类型/缺分录都拦截', async () => {
      const noSubject = await saveTemplate(
        input({ entries: [entry({ id: '1', subjectCode: '' }), entry({ id: '2' })] }),
      );
      expect(noSubject.code).toBe(500);
      const ghostSubject = await saveTemplate(
        input({
          entries: [
            entry({ id: '1', subjectCode: '9999', demoAmount: 100 }),
            entry({ id: '2', subjectCode: '1001', demoAmount: 100 }),
          ],
        }),
      );
      expect(ghostSubject.code).toBe(500);
      const noExpr = await saveTemplate(
        input({
          entries: [
            entry({ id: '1', amountExpr: '' }),
            entry({ id: '2', demoAmount: 100, subjectCode: '6001', amountExpr: '{x}' }),
          ],
        }),
      );
      expect(noExpr.code).toBe(500);
      const noType = await saveTemplate(input({ applicableTypes: [] }));
      expect(noType.code).toBe(500);
      const noEntries = await saveTemplate(input({ entries: [] }));
      expect(noEntries.code).toBe(500);
    });

    it('F-02：父级科目与封存科目不能用于模板分录（服务层强制）', async () => {
      const parent = await saveTemplate(
        input({
          entries: [
            entry({ id: '1', direction: 'DEBIT', subjectCode: '1002', demoAmount: 100 }),
            entry({ id: '2', direction: 'CREDIT', subjectCode: '6001', demoAmount: 100 }),
          ],
        }),
      );
      expect(parent.code).toBe(500);
      expect(parent.message).toContain('非末级');
      await sealSubject('1001', true);
      const sealed = await saveTemplate(
        input({
          entries: [
            entry({ id: '1', direction: 'DEBIT', subjectCode: '1001', demoAmount: 100 }),
            entry({ id: '2', direction: 'CREDIT', subjectCode: '6001', demoAmount: 100 }),
          ],
        }),
      );
      expect(sealed.code).toBe(500);
      expect(sealed.message).toContain('已封存');
    });

    it('样例金额必须非负（PR #17 审查项）', async () => {
      const negative = await saveTemplate(
        input({
          entries: [
            entry({ id: '1', direction: 'DEBIT', demoAmount: -100 }),
            entry({ id: '2', direction: 'CREDIT', demoAmount: -100 }),
          ],
        }),
      );
      expect(negative.code).toBe(500);
      expect(negative.message).toContain('大于等于 0');
    });

    it('合法模板创建成功：冗余名回填、编码唯一', async () => {
      const created = await saveTemplate(
        input({
          code: 'TPL-NEW',
          entries: [
            entry({ id: '1', direction: 'DEBIT', subjectCode: '1001', demoAmount: 50 }),
            entry({ id: '2', direction: 'CREDIT', subjectCode: '6001', demoAmount: 50 }),
          ],
        }),
      );
      expect(created.code).toBe(200);
      expect(created.data.entries.find((e) => e.subjectCode === '1001')?.subjectName).toBe(
        '库存现金',
      );
      const dup = await saveTemplate(input({ code: 'TPL-NEW' }));
      expect(dup.code).toBe(500);
    });

    it('编辑模板：更新生效，编码不可与他人重复', async () => {
      const updated = await saveTemplate(
        input({ id: 'TPL-RCP', code: 'TPL-RCP', name: '收款单生成凭证（改）' }),
      );
      expect(updated.code).toBe(200);
      expect((await getTemplate('TPL-RCP')).data?.name).toBe('收款单生成凭证（改）');
      const conflict = await saveTemplate(
        input({ id: 'TPL-RCP', code: 'TPL-AR', name: '改别人编码' }),
      );
      expect(conflict.code).toBe(500);
    });

    it('删除模板生效', async () => {
      const created = await saveTemplate(input({ code: 'TPL-DEL' }));
      const deleted = await deleteTemplate(created.data.id);
      expect(deleted.code).toBe(200);
      expect((await listTemplates()).data).toHaveLength(4);
    });
  });
});
