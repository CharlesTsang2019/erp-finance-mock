import { SEED_SETTINGS } from './seeds/seedSettings';
import { SEED_SUBJECTS } from './seeds/seedSubjects';
import { SEED_VOUCHERS } from './seeds/seedVouchers';
import { SEED_VOUCHER_TEMPLATES } from './seeds/seedVoucherTemplates';
import type {
  MockAuxItem,
  MockBook,
  MockCashFlowItem,
  MockPartnerMapping,
  MockPayAccount,
  MockPeriod,
  MockSubject,
  MockVoucher,
  MockVoucherTemplate,
} from './types';

/**
 * FinanceMock 内存仓库基座：全部演示数据只经本文件读写，随 dev server 进程存在。
 * mock 文件变更或 dev server 重启都会让模块重载、回到种子（平台行为，README 已知限制）。
 */

/** 快照键前缀（沿用浏览器本地存储时期的键名，旧备份文件可直接导入） */
export const FIN_MOCK_NS = 'finMock.';

/** 种子版本：种子结构演进时升级（备份缺此键则拒绝导入） */
export const FIN_MOCK_SEED_VERSION = 2;

export const FIN_MOCK_KEYS = {
  seq: `${FIN_MOCK_NS}__seq`,
  seedVersion: `${FIN_MOCK_NS}__seedVersion`,
} as const;

export interface Store {
  subjects: MockSubject[];
  vouchers: MockVoucher[];
  book: MockBook;
  periods: MockPeriod[];
  auxItems: MockAuxItem[];
  partnerMappings: MockPartnerMapping[];
  payAccounts: MockPayAccount[];
  cashFlowItems: MockCashFlowItem[];
  voucherTemplates: MockVoucherTemplate[];
}

export type CollectionKey = keyof Store;

/** 全部集合键（快照与重置按此遍历） */
const COLLECTION_KEYS: CollectionKey[] = [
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

/** 种子凭证已占用的最大号（发号计数不低于它，防新凭证与种子重号） */
const SEED_MAX_SEQ = Math.max(...SEED_VOUCHERS.map((v) => Number(v.id)));

/** 深拷贝（种子与快照都是纯 JSON 数据；单测的 jsdom 运行时没有 structuredClone，故用 JSON 往返） */
function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T; // NOSONAR 单测的 jsdom 运行时没有 structuredClone
}

function seedStore(): Store {
  return clone({
    subjects: SEED_SUBJECTS,
    vouchers: SEED_VOUCHERS,
    book: SEED_SETTINGS.book,
    periods: SEED_SETTINGS.periods,
    auxItems: SEED_SETTINGS.auxItems,
    partnerMappings: SEED_SETTINGS.partnerMappings,
    payAccounts: SEED_SETTINGS.payAccounts,
    cashFlowItems: SEED_SETTINGS.cashFlowItems,
    voucherTemplates: SEED_VOUCHER_TEMPLATES,
  });
}

let store: Store = seedStore();
let seq = SEED_MAX_SEQ;

/** 清全部内存集合并回种子 */
export function dbReset(): void {
  store = seedStore();
  seq = SEED_MAX_SEQ;
}

/** 取集合（数组为活动引用；改完请用 dbSet 写回新数组） */
export function dbGet<K extends CollectionKey>(key: K): Store[K] {
  return store[key];
}

/** 整键覆盖写回 */
export function dbSet<K extends CollectionKey>(key: K, value: Store[K]): void {
  store[key] = value;
}

/** 全局发号：递增，起号＝种子最大号＋1（单号与数字 id 共用） */
export function dbNextSeq(): number {
  seq += 1;
  return seq;
}

/** 全集合快照（含种子版本标记与发号计数；供 demo 导出端点） */
export function dbSnapshot(): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {
    [FIN_MOCK_KEYS.seedVersion]: FIN_MOCK_SEED_VERSION,
    [FIN_MOCK_KEYS.seq]: seq,
  };
  COLLECTION_KEYS.forEach((key) => {
    snapshot[FIN_MOCK_NS + key] = store[key];
  });
  return clone(snapshot);
}

/** 整包恢复（调用方先校验；只认已知集合键，其余键忽略） */
export function dbRestore(snapshot: Record<string, unknown>): void {
  dbReset();
  COLLECTION_KEYS.forEach((key) => {
    const value = snapshot[FIN_MOCK_NS + key];
    if (value !== undefined) {
      dbSet(key, clone(value) as Store[CollectionKey]);
    }
  });
  const seqValue = snapshot[FIN_MOCK_KEYS.seq];
  if (typeof seqValue === 'number') {
    seq = seqValue;
  }
}
