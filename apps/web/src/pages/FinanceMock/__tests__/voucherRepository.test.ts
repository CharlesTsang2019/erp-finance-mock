import {
  auditVoucher,
  createVoucher,
  deleteVoucher,
  getVoucher,
  listVouchers,
  postVoucher,
  reverseVoucher,
  unauditVoucher,
  updateVoucher,
} from '../mock-data/voucher/repository';
import { dbGet, dbReset, dbSet } from '../mock-data/db';
import { MAX_PAGE_SIZE } from '../mock-data/shared/result';
import type { MockVoucher, MockVoucherEntry } from '../mock-data/types';
import { dataOf, messageOf } from './testHelpers';

/** 全量凭证（新号在前） */
function allVouchers(): MockVoucher[] {
  return dataOf(listVouchers({ size: MAX_PAGE_SIZE })).list;
}

/** 直接在内存仓库封存科目（封存仓库属设置域，后续批次迁入） */
function sealSubjectInStore(code: string): void {
  dbSet(
    'subjects',
    dbGet('subjects').map((s) => (s.code === code ? { ...s, sealed: true } : s)),
  );
}

/** 构造一张平衡分录输入 */
function balancedEntries(): MockVoucherEntry[] {
  return [
    {
      id: 't1',
      subjectCode: '1001',
      subjectName: '库存现金',
      summary: '测试借',
      debit: 100,
      credit: 0,
    },
    {
      id: 't2',
      subjectCode: '6001',
      subjectName: '主营业务收入',
      summary: '测试贷',
      debit: 0,
      credit: 100,
    },
  ];
}

describe('FinanceMock voucherRepository（内存仓库）', () => {
  beforeEach(() => {
    dbReset();
  });

  describe('种子与列表', () => {
    it('默认重灌 5 张种子凭证且新号在前（倒序）', () => {
      const rows = allVouchers();
      expect(rows).toHaveLength(5);
      expect(rows[0].voucherNo).toBe('记-0005');
      expect(rows[4].voucherNo).toBe('记-0001');
    });

    it('period / status / keyword 过滤生效', () => {
      expect(dataOf(listVouchers({ period: '2026-12' })).total).toBe(5);
      expect(dataOf(listVouchers({ period: '2026-11' })).total).toBe(0);
      expect(dataOf(listVouchers({ status: 'DRAFT' })).total).toBe(2);
      const byKeyword = dataOf(listVouchers({ keyword: '工资' }));
      expect(byKeyword.total).toBe(1);
      expect(byKeyword.list[0].voucherNo).toBe('记-0003');
    });

    it('分页：size 2 时共 3 页，第 1 页 2 条、第 3 页 1 条', () => {
      const page1 = dataOf(listVouchers({ page: 1, size: 2 }));
      expect(page1.list).toHaveLength(2);
      expect(page1.pages).toBe(3);
      const page3 = dataOf(listVouchers({ page: 3, size: 2 }));
      expect(page3.list).toHaveLength(1);
      expect(page3.total).toBe(5);
    });

    it('分页：size 超上限按 200 切', () => {
      const page = dataOf(listVouchers({ size: 500 }));
      expect(page.size).toBe(200);
      expect(page.list).toHaveLength(5);
    });

    it('分页：越界返回空页，total 不变', () => {
      const page = dataOf(listVouchers({ page: 99, size: 20 }));
      expect(page.list).toHaveLength(0);
      expect(page.total).toBe(5);
    });
  });

  describe('发号与新建', () => {
    it('新建凭证发号记-0006 并为草稿', () => {
      const created = dataOf(
        createVoucher({
          period: '2026-12',
          voucherDate: '2026-12-15',
          summary: '新建测试',
          entries: balancedEntries(),
        }),
      );
      expect(created.voucherNo).toBe('记-0006');
      expect(created.status).toBe('DRAFT');
      expect(allVouchers()).toHaveLength(6);
    });

    it('借贷不平衡返回业务失败', () => {
      const message = messageOf(
        createVoucher({
          period: '2026-12',
          voucherDate: '2026-12-15',
          summary: '不平衡',
          entries: [
            { id: 'a', subjectCode: '1001', subjectName: '库存现金', debit: 100, credit: 0 },
            { id: 'b', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 90 },
          ],
        }),
      );
      expect(message).toContain('借贷不平衡');
    });

    it('合计为 0（全部空行）也判不平衡', () => {
      const result = createVoucher({
        period: '2026-12',
        voucherDate: '2026-12-15',
        summary: '全零',
        entries: [{ id: 'a', subjectCode: '1001', subjectName: '库存现金', debit: 0, credit: 0 }],
      });
      expect(result.ok).toBe(false);
    });

    it('空分录列表返回业务失败', () => {
      const result = createVoucher({
        period: '2026-12',
        voucherDate: '2026-12-15',
        summary: '空分录',
        entries: [],
      });
      expect(result.ok).toBe(false);
    });

    it('createVoucher 不认入参 id：带 id 也按新建发号，不覆盖已有凭证', () => {
      const created = dataOf(
        createVoucher({
          id: '1',
          period: '2026-12',
          voucherDate: '2026-12-15',
          summary: '带 id 的新建',
          entries: balancedEntries(),
        }),
      );
      expect(created.id).toBe('6');
      expect(allVouchers().find((v) => v.id === '1')?.summary).not.toBe('带 id 的新建');
    });
  });

  describe('编辑与删除（仅 DRAFT）', () => {
    it('草稿可整体更新', () => {
      dataOf(
        updateVoucher('1', {
          period: '2026-12',
          voucherDate: '2026-12-02',
          summary: '改过的摘要',
          entries: balancedEntries(),
        }),
      );
      const edited = allVouchers().find((v) => v.id === '1');
      expect(edited?.summary).toBe('改过的摘要');
      expect(edited?.voucherNo).toBe('记-0001');
    });

    it('非草稿更新被拒绝', () => {
      const message = messageOf(
        updateVoucher('4', {
          period: '2026-12',
          voucherDate: '2026-12-08',
          summary: '不该改成功',
          entries: balancedEntries(),
        }),
      );
      expect(message).toContain('草稿');
    });

    it('草稿可删除，非草稿删除被拒绝', () => {
      expect(dataOf(deleteVoucher('1'))).toBe(true);
      expect(allVouchers().find((v) => v.id === '1')).toBeUndefined();

      expect(deleteVoucher('4').ok).toBe(false);
    });

    it('updateVoucher 只认路径 id：入参 id 与路径不一致时改的是路径那张', () => {
      dataOf(
        updateVoucher('2', {
          id: '1',
          period: '2026-12',
          voucherDate: '2026-12-03',
          summary: '按路径改 2',
          entries: balancedEntries(),
        }),
      );
      const rows = allVouchers();
      expect(rows.find((v) => v.id === '2')?.summary).toBe('按路径改 2');
      expect(rows.find((v) => v.id === '1')?.summary).not.toBe('按路径改 2');
    });
  });

  describe('状态机流转', () => {
    it('DRAFT → APPROVED → POSTED 全链', () => {
      expect(dataOf(auditVoucher('1')).status).toBe('APPROVED');
      expect(dataOf(postVoucher('1')).status).toBe('POSTED');
    });

    it('非法流转被拒绝（草稿直接过账）', () => {
      expect(messageOf(postVoucher('1'))).toContain('状态不允许');
    });

    it('审核后再审核被拒绝', () => {
      dataOf(auditVoucher('1'));
      expect(auditVoucher('1').ok).toBe(false);
    });

    it('反审核：APPROVED → DRAFT 成功', () => {
      const unaudited = dataOf(unauditVoucher('3'));
      expect(unaudited.status).toBe('DRAFT');
      expect(allVouchers().find((v) => v.id === '3')?.status).toBe('DRAFT');
    });

    it('反审核被拒绝：草稿与已过账都不是已审核状态', () => {
      expect(messageOf(unauditVoucher('1'))).toContain('状态不允许');
      expect(messageOf(unauditVoucher('4'))).toContain('状态不允许');
    });
  });

  describe('红冲', () => {
    it('POSTED → 原单 REVERSED＋生成红字凭证（负向分录、原号-R、借贷相抵）', () => {
      const flushed = dataOf(reverseVoucher('4'));
      expect(flushed.status).toBe('REVERSED');

      const rows = allVouchers();
      expect(rows).toHaveLength(6);
      const reversal = rows.find((v) => v.voucherNo === '记-0004-R');
      expect(reversal).toBeDefined();
      expect(reversal?.status).toBe('POSTED');
      const debitSum = reversal!.entries.reduce((s, e) => s + e.debit, 0);
      const creditSum = reversal!.entries.reduce((s, e) => s + e.credit, 0);
      // 负向分录：借合计 == 贷合计 且均为负
      expect(debitSum).toBe(creditSum);
      expect(debitSum).toBeLessThan(0);
      expect(reversal!.entries[0].debit).toBe(-3000);
    });

    it('非 POSTED 红冲被拒绝', () => {
      expect(reverseVoucher('1').ok).toBe(false);
    });
  });

  describe('单张查询', () => {
    it('命中返回凭证；不存在返回业务失败', () => {
      expect(dataOf(getVoucher('3')).voucherNo).toBe('记-0003');
      expect(messageOf(getVoucher('999'))).toContain('不存在');
    });
  });

  describe('记账科目末级校验（PR #17 F-02，仓库层强制）', () => {
    it('父级科目（1002 有下级）不能用于凭证', () => {
      const message = messageOf(
        createVoucher({
          period: '2026-12',
          voucherDate: '2026-12-24',
          summary: '父级科目分录',
          entries: [
            { id: 'p1', subjectCode: '1002', subjectName: '银行存款', debit: 100, credit: 0 },
            { id: 'p2', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 100 },
          ],
        }),
      );
      expect(message).toContain('非末级');
    });

    it('封存科目不能用于凭证', () => {
      sealSubjectInStore('1122');
      const message = messageOf(
        createVoucher({
          period: '2026-12',
          voucherDate: '2026-12-24',
          summary: '封存科目分录',
          entries: [
            { id: 's1', subjectCode: '1122', subjectName: '应收账款', debit: 100, credit: 0 },
            { id: 's2', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 100 },
          ],
        }),
      );
      expect(message).toContain('已封存');
    });

    it('不存在的科目不能用于凭证', () => {
      const message = messageOf(
        createVoucher({
          period: '2026-12',
          voucherDate: '2026-12-24',
          summary: '幽灵科目分录',
          entries: [
            { id: 'g1', subjectCode: '9999', subjectName: '', debit: 100, credit: 0 },
            { id: 'g2', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 100 },
          ],
        }),
      );
      expect(message).toContain('不存在');
    });
  });

  it('重置演示数据后回到种子 5 张', () => {
    dataOf(deleteVoucher('1'));
    expect(allVouchers()).toHaveLength(4);
    dbReset();
    expect(allVouchers()).toHaveLength(5);
  });
});
