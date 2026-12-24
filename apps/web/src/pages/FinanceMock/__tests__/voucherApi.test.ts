import { finMockReset } from '../services/storage';
import {
  auditVoucher,
  deleteVoucher,
  listVouchers,
  postVoucher,
  reverseVoucher,
  saveVoucher,
} from '../services/voucherApi';
import { sealSubject } from '../services/subjectApi';
import type { MockVoucher } from '../services/types';

async function loadAll(): Promise<MockVoucher[]> {
  const res = await listVouchers();
  return res.data;
}

/** 构造一张平衡分录输入 */
function balancedEntries() {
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

describe('FinanceMock voucherApi', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('种子与列表', () => {
    it('默认重灌 5 张种子凭证且新号在前（倒序）', async () => {
      const rows = await loadAll();
      expect(rows).toHaveLength(5);
      expect(rows[0].voucherNo).toBe('记-0005');
      expect(rows[4].voucherNo).toBe('记-0001');
    });

    it('period / status / keyword 过滤生效', async () => {
      const byPeriod = await listVouchers({ period: '2026-12' });
      expect(byPeriod.data).toHaveLength(5);
      const byBadPeriod = await listVouchers({ period: '2026-11' });
      expect(byBadPeriod.data).toHaveLength(0);
      const byStatus = await listVouchers({ status: 'DRAFT' });
      expect(byStatus.data).toHaveLength(2);
      const byKeyword = await listVouchers({ keyword: '工资' });
      expect(byKeyword.data).toHaveLength(1);
      expect(byKeyword.data[0].voucherNo).toBe('记-0003');
    });
  });

  describe('发号与新建', () => {
    it('新建凭证发号记-0006 并为草稿', async () => {
      const res = await saveVoucher({
        period: '2026-12',
        voucherDate: '2026-12-15',
        summary: '新建测试',
        entries: balancedEntries(),
      });
      expect(res.code).toBe(200);
      expect(res.data.voucherNo).toBe('记-0006');
      expect(res.data.status).toBe('DRAFT');
      expect(await loadAll()).toHaveLength(6);
    });

    it('借贷不平衡返回 code 500 信封', async () => {
      const res = await saveVoucher({
        period: '2026-12',
        voucherDate: '2026-12-15',
        summary: '不平衡',
        entries: [
          { id: 'a', subjectCode: '1001', subjectName: '库存现金', debit: 100, credit: 0 },
          { id: 'b', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 90 },
        ],
      });
      expect(res.code).toBe(500);
      expect(res.message).toContain('借贷不平衡');
    });

    it('合计为 0（全部空行）也判不平衡', async () => {
      const res = await saveVoucher({
        period: '2026-12',
        voucherDate: '2026-12-15',
        summary: '全零',
        entries: [{ id: 'a', subjectCode: '1001', subjectName: '库存现金', debit: 0, credit: 0 }],
      });
      expect(res.code).toBe(500);
    });

    it('空分录列表返回 code 500', async () => {
      const res = await saveVoucher({
        period: '2026-12',
        voucherDate: '2026-12-15',
        summary: '空分录',
        entries: [],
      });
      expect(res.code).toBe(500);
    });
  });

  describe('编辑与删除（仅 DRAFT）', () => {
    it('草稿可整体更新', async () => {
      const res = await saveVoucher({
        id: '1',
        period: '2026-12',
        voucherDate: '2026-12-02',
        summary: '改过的摘要',
        entries: balancedEntries(),
      });
      expect(res.code).toBe(200);
      const rows = await loadAll();
      const edited = rows.find((v) => v.id === '1');
      expect(edited?.summary).toBe('改过的摘要');
      expect(edited?.voucherNo).toBe('记-0001');
    });

    it('非草稿更新被拒绝', async () => {
      const res = await saveVoucher({
        id: '4',
        period: '2026-12',
        voucherDate: '2026-12-08',
        summary: '不该改成功',
        entries: balancedEntries(),
      });
      expect(res.code).toBe(500);
      expect(res.message).toContain('草稿');
    });

    it('草稿可删除，非草稿删除被拒绝', async () => {
      const ok = await deleteVoucher('1');
      expect(ok.code).toBe(200);
      const rows = await loadAll();
      expect(rows.find((v) => v.id === '1')).toBeUndefined();

      const denied = await deleteVoucher('4');
      expect(denied.code).toBe(500);
    });
  });

  describe('状态机流转', () => {
    it('DRAFT → APPROVED → POSTED 全链', async () => {
      const audited = await auditVoucher('1');
      expect(audited.code).toBe(200);
      expect(audited.data.status).toBe('APPROVED');
      const posted = await postVoucher('1');
      expect(posted.code).toBe(200);
      expect(posted.data.status).toBe('POSTED');
    });

    it('非法流转被拒绝（草稿直接过账）', async () => {
      const res = await postVoucher('1');
      expect(res.code).toBe(500);
      expect(res.message).toContain('状态不允许');
    });

    it('审核后再审核被拒绝', async () => {
      await auditVoucher('1');
      const again = await auditVoucher('1');
      expect(again.code).toBe(500);
    });
  });

  describe('红冲', () => {
    it('POSTED → 原单 REVERSED＋生成红字凭证（负向分录、原号-R、借贷相抵）', async () => {
      const res = await reverseVoucher('4');
      expect(res.code).toBe(200);
      expect(res.data.status).toBe('REVERSED');

      const rows = await loadAll();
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

    it('非 POSTED 红冲被拒绝', async () => {
      const res = await reverseVoucher('1');
      expect(res.code).toBe(500);
    });
  });

  describe('记账科目末级校验（PR #17 F-02，服务层强制）', () => {
    it('父级科目（1002 有下级）不能用于凭证', async () => {
      const res = await saveVoucher({
        period: '2026-12',
        voucherDate: '2026-12-24',
        summary: '父级科目分录',
        entries: [
          { id: 'p1', subjectCode: '1002', subjectName: '银行存款', debit: 100, credit: 0 },
          { id: 'p2', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 100 },
        ],
      });
      expect(res.code).toBe(500);
      expect(res.message).toContain('非末级');
    });

    it('封存科目不能用于凭证', async () => {
      await sealSubject('1122', true);
      const res = await saveVoucher({
        period: '2026-12',
        voucherDate: '2026-12-24',
        summary: '封存科目分录',
        entries: [
          { id: 's1', subjectCode: '1122', subjectName: '应收账款', debit: 100, credit: 0 },
          { id: 's2', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 100 },
        ],
      });
      expect(res.code).toBe(500);
      expect(res.message).toContain('已封存');
    });

    it('不存在的科目不能用于凭证', async () => {
      const res = await saveVoucher({
        period: '2026-12',
        voucherDate: '2026-12-24',
        summary: '幽灵科目分录',
        entries: [
          { id: 'g1', subjectCode: '9999', subjectName: '', debit: 100, credit: 0 },
          { id: 'g2', subjectCode: '6001', subjectName: '主营业务收入', debit: 0, credit: 100 },
        ],
      });
      expect(res.code).toBe(500);
      expect(res.message).toContain('不存在');
    });
  });

  it('重置演示数据后回到种子 5 张', async () => {
    await deleteVoucher('1');
    expect(await loadAll()).toHaveLength(4);
    finMockReset();
    expect(await loadAll()).toHaveLength(5);
  });
});
