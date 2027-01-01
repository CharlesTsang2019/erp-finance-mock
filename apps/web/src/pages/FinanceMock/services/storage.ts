import { FIN_MOCK_SEED_VERSION } from '../mock-data/db';

/**
 * FinanceMock localStorage 基座。
 * 全模块所有 localStorage 键只经本文件读写；键统一带 `finMock.` 前缀。
 * 已知限制（演示场景接受）：整键覆盖无合并；多页签并发写后写者胜，演示用单页签。
 */

/** 命名空间前缀 */
export const FIN_MOCK_NS = 'finMock.';

/** 全部受管键 */
export const FIN_MOCK_KEYS = {
  subjects: `${FIN_MOCK_NS}subjects`,
  vouchers: `${FIN_MOCK_NS}vouchers`,
  book: `${FIN_MOCK_NS}book`,
  periods: `${FIN_MOCK_NS}periods`,
  auxItems: `${FIN_MOCK_NS}auxItems`,
  partnerMappings: `${FIN_MOCK_NS}partnerMappings`,
  payAccounts: `${FIN_MOCK_NS}payAccounts`,
  cashFlowItems: `${FIN_MOCK_NS}cashFlowItems`,
  voucherTemplates: `${FIN_MOCK_NS}voucherTemplates`,
  seq: `${FIN_MOCK_NS}__seq`,
  seedVersion: `${FIN_MOCK_NS}__seedVersion`,
} as const;

/** 整键覆盖保存 */
export function finMockSave<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

/** 读取：缺失/损坏（JSON 解析失败）时写种子并返回 */
export function finMockLoad<T>(key: string, seed: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      const value = seed();
      finMockSave(key, value);
      return value;
    }
    return JSON.parse(raw) as T;
  } catch {
    const value = seed();
    finMockSave(key, value);
    return value;
  }
}

/** 发号计数递增，起号 1（单号与数字 id 共用） */
export function finMockNextSeq(): number {
  const current = Number(localStorage.getItem(FIN_MOCK_KEYS.seq)) || 0;
  const next = current + 1;
  localStorage.setItem(FIN_MOCK_KEYS.seq, String(next));
  return next;
}

/** 清 finMock.* 全部键 → 重灌种子版本标记（业务键在下次 finMockLoad 时惰性重灌） */
export function finMockReset(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (k && k.startsWith(FIN_MOCK_NS)) {
      keys.push(k);
    }
  }
  keys.forEach((k) => localStorage.removeItem(k));
  finMockSave(FIN_MOCK_KEYS.seedVersion, FIN_MOCK_SEED_VERSION);
}

/** 全键 JSON 快照字符串（下载备份用） */
export function finMockExport(): string {
  const snapshot: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (k && k.startsWith(FIN_MOCK_NS)) {
      snapshot[k] = finMockLoad(k, () => null);
    }
  }
  return JSON.stringify(snapshot, null, 2);
}

/** 校验含种子版本标记后整包恢复（替换现有全部 finMock.* 键） */
export function finMockImport(json: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('备份文件不是合法 JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('备份文件格式不正确');
  }
  const snapshot = parsed as Record<string, unknown>;
  if (!('finMock.__seedVersion' in snapshot)) {
    throw new Error('备份文件缺少种子版本信息');
  }
  // 先清现有键，再整包恢复（仅接受 finMock.* 前缀键，防注入任意键）
  finMockReset();
  Object.keys(snapshot).forEach((k) => {
    if (k.startsWith(FIN_MOCK_NS)) {
      finMockSave(k, snapshot[k]);
    }
  });
}
