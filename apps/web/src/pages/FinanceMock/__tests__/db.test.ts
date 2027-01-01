import {
  FIN_MOCK_KEYS,
  FIN_MOCK_NS,
  dbGet,
  dbNextSeq,
  dbReset,
  dbRestore,
  dbSet,
  dbSnapshot,
} from '../mock-data/db';
import { SEED_VOUCHERS } from '../mock-data/seeds/seedVouchers';
import type { MockVoucher } from '../mock-data/types';

/** 全部集合键（与 db.ts 的 COLLECTION_KEYS 一致） */
const COLLECTIONS = [
  'subjects',
  'vouchers',
  'book',
  'periods',
  'auxItems',
  'partnerMappings',
  'payAccounts',
  'cashFlowItems',
  'voucherTemplates',
];

describe('FinanceMock 内存仓库基座', () => {
  beforeEach(() => {
    dbReset();
  });

  describe('dbGet / dbSet', () => {
    it('初始即种子：凭证 5 张、科目非空、账套为演示账套', () => {
      expect(dbGet('vouchers')).toHaveLength(5);
      expect(dbGet('subjects').length).toBeGreaterThan(0);
      expect(dbGet('book').id).toBe('demo');
    });

    it('整键覆盖写回后可读回', () => {
      const list = dbGet('vouchers');
      dbSet('vouchers', list.slice(0, 2));
      expect(dbGet('vouchers')).toHaveLength(2);
      dbSet('vouchers', list);
      expect(dbGet('vouchers')).toHaveLength(5);
    });

    it('dbReset 清全部集合并回种子（内存改动消失）', () => {
      dbSet('vouchers', dbGet('vouchers').slice(1));
      dbNextSeq();
      dbReset();
      expect(dbGet('vouchers')).toHaveLength(5);
      expect(dbNextSeq()).toBe(6);
    });
  });

  describe('dbNextSeq', () => {
    it('起号＝种子最大号＋1（6）并递增', () => {
      expect(dbNextSeq()).toBe(6);
      expect(dbNextSeq()).toBe(7);
      expect(dbNextSeq()).toBe(8);
    });

    it('重置后重新起号 6', () => {
      dbNextSeq();
      dbNextSeq();
      dbReset();
      expect(dbNextSeq()).toBe(6);
    });
  });

  describe('dbSnapshot', () => {
    it('快照含种子版本标记、发号计数与全部集合键', () => {
      const snapshot = dbSnapshot();
      expect(snapshot[FIN_MOCK_KEYS.seedVersion]).toBe(2);
      expect(snapshot[FIN_MOCK_KEYS.seq]).toBe(5);
      COLLECTIONS.forEach((key) => {
        expect(`${FIN_MOCK_NS}${key}` in snapshot).toBe(true);
      });
      expect((snapshot[`${FIN_MOCK_NS}vouchers`] as MockVoucher[]).length).toBe(5);
    });

    it('快照是深拷贝：改动快照不影响内存仓库', () => {
      const snapshot = dbSnapshot();
      (snapshot[`${FIN_MOCK_NS}vouchers`] as MockVoucher[]).length = 0;
      expect(dbGet('vouchers')).toHaveLength(5);
    });
  });

  describe('dbRestore', () => {
    it('整包恢复后集合替换、发号计数随快照恢复', () => {
      dbRestore({ [`${FIN_MOCK_NS}vouchers`]: [{ id: 'new' }], [FIN_MOCK_KEYS.seq]: 7 });
      expect(dbGet('vouchers')).toEqual([{ id: 'new' }]);
      expect(dbNextSeq()).toBe(8);
    });

    it('只认已知集合键：非 finMock 前缀键与未知键一律忽略', () => {
      dbRestore({
        'evil.key': 'injected',
        [`${FIN_MOCK_NS}unknown`]: { x: 1 },
        [FIN_MOCK_KEYS.seedVersion]: 1,
      });
      expect(dbGet('vouchers')).toHaveLength(5);
      expect(Object.keys(dbSnapshot()).some((k) => k.startsWith('evil'))).toBe(false);
    });

    it('缺某集合键时该集合保持种子', () => {
      dbSet('vouchers', []);
      dbRestore({ [`${FIN_MOCK_NS}subjects`]: dbGet('subjects') });
      expect(dbGet('vouchers')).toHaveLength(5);
    });
  });

  it('种子常量不被内存改动污染：改内存集合后种子仍是原样', () => {
    const before = JSON.stringify(SEED_VOUCHERS);
    dbGet('vouchers')[0].summary = '改坏';
    dbSet('vouchers', []);
    expect(JSON.stringify(SEED_VOUCHERS)).toBe(before);
    dbReset();
    expect(dbGet('vouchers')[0].summary).not.toBe('改坏');
  });

  it('所有受管键都带 finMock. 前缀', () => {
    Object.values(FIN_MOCK_KEYS).forEach((key) => {
      expect(key.startsWith(FIN_MOCK_NS)).toBe(true);
    });
  });
});
