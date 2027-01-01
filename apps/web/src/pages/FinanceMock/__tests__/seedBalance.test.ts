import { SEED_SUBJECTS } from '../mock-data/seeds/seedSubjects';
import { SEED_VOUCHERS } from '../mock-data/seeds/seedVouchers';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

describe('种子凭证借贷平衡', () => {
  it('共 5 张种子凭证', () => {
    expect(SEED_VOUCHERS).toHaveLength(5);
  });

  it('状态分布：DRAFT×2、APPROVED×1、POSTED×2', () => {
    const byStatus = SEED_VOUCHERS.reduce<Record<string, number>>((acc, v) => {
      acc[v.status] = (acc[v.status] ?? 0) + 1;
      return acc;
    }, {});
    expect(byStatus).toEqual({ DRAFT: 2, APPROVED: 1, POSTED: 2 });
  });

  it('每张凭证借合计 == 贷合计 且 > 0', () => {
    SEED_VOUCHERS.forEach((v) => {
      const debit = round2(v.entries.reduce((s, e) => s + e.debit, 0));
      const credit = round2(v.entries.reduce((s, e) => s + e.credit, 0));
      expect(debit).toBe(credit);
      expect(debit).toBeGreaterThan(0);
    });
  });

  it('所有金额都是两位小数以内', () => {
    SEED_VOUCHERS.forEach((v) => {
      v.entries.forEach((e) => {
        expect(e.debit).toBe(round2(e.debit));
        expect(e.credit).toBe(round2(e.credit));
      });
    });
  });

  it('所有科目编码都在种子科目表内且科目名一致', () => {
    const subjects = new Map(SEED_SUBJECTS.map((s) => [s.code, s]));
    SEED_VOUCHERS.forEach((v) => {
      v.entries.forEach((e) => {
        const subject = subjects.get(e.subjectCode);
        expect(subject).toBeDefined();
        expect(e.subjectName).toBe(subject?.name);
      });
    });
  });

  it('期间与默认期间一致', () => {
    SEED_VOUCHERS.forEach((v) => {
      expect(v.period).toBe('2026-12');
    });
  });
});
