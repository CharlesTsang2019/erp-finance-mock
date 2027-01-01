import { SEED_SETTINGS } from './seeds/seedSettings';
import { SEED_SUBJECTS } from './seeds/seedSubjects';
import { SEED_VOUCHERS } from './seeds/seedVouchers';
import { SEED_VOUCHER_TEMPLATES } from './seeds/seedVoucherTemplates';
import { fail, ok, type BizResult } from './shared/result';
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

/** 非数组对象判定（快照 book 的形状；也用于识别带 id 的记录） */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

/**
 * 校验快照各集合键的形状：数组集合须为数组、book 须为非数组对象；缺键不校验。
 * 合法返回 undefined，否则返回失败文案（纯函数，不动仓库）。
 */
function snapshotShapeError(snapshot: Record<string, unknown>): string | undefined {
  const bad = COLLECTION_KEYS.find((key) => {
    const value = snapshot[FIN_MOCK_NS + key];
    return value !== undefined && !(key === 'book' ? isObject(value) : Array.isArray(value));
  });
  if (bad === undefined) {
    return undefined;
  }
  const expected = bad === 'book' ? '对象' : '数组';
  return `备份文件数据格式不正确（${FIN_MOCK_NS}${bad} 应为${expected}）`;
}

/** 记录 id 的数值：number 或纯数字字符串；其余（如 '6-e1'）记 0 */
function numericId(record: unknown): number {
  if (!isObject(record)) {
    return 0;
  }
  const { id } = record;
  if (typeof id === 'number') {
    return Number.isFinite(id) ? Math.floor(id) : 0;
  }
  return typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : 0;
}

/** 集合内最大的数值 id（发号计数只被凭证 id 派生，故只对凭证集合调用） */
function maxNumericId(list: readonly unknown[]): number {
  return list.reduce<number>((max, item) => Math.max(max, numericId(item)), 0);
}

/**
 * 整包恢复：先校验集合形状，非法则整包拒绝且不落任何键（业务失败，与「缺种子版本」同口径）；
 * 只认已知集合键，其余键忽略。
 * 恢复后发号计数抬到 max(快照 __seq、凭证最大数值 id、种子最大号)，
 * 防新凭证与快照内凭证重号。
 */
export function dbRestore(snapshot: Record<string, unknown>): BizResult<boolean> {
  const shapeError = snapshotShapeError(snapshot);
  if (shapeError !== undefined) {
    return fail(shapeError);
  }
  dbReset();
  COLLECTION_KEYS.forEach((key) => {
    const value = snapshot[FIN_MOCK_NS + key];
    if (value !== undefined) {
      dbSet(key, clone(value) as Store[CollectionKey]);
    }
  });
  const seqValue = snapshot[FIN_MOCK_KEYS.seq];
  const snapshotSeq =
    typeof seqValue === 'number' && Number.isFinite(seqValue) ? Math.floor(seqValue) : 0;
  seq = Math.max(snapshotSeq, maxNumericId(dbGet('vouchers')), SEED_MAX_SEQ);
  return ok(true);
}
