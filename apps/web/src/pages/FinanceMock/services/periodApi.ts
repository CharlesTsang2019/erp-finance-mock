import { DEFAULT_PERIOD } from '../constants';
import { SEED_SETTINGS } from '../mock-data/seeds/seedSettings';
import { FIN_MOCK_KEYS, finMockLoad, finMockSave } from './storage';
import { nowString, withDelay, withDelayError } from './mockApi';
import type { ApiRes, MockBook, MockPeriod, MockPeriodStatus } from './types';

/**
 * 会计期间 API（P-03）。
 * 期间状态机：未启用 → 已启用 →（期末处理模块，未上线）已结账。
 * 结账/反结账/年结属期末处理域（P-18），本页只提供启用动作。
 * 不变量（PR #17 审查修复 F-01）：全程至多一个已启用期间，且账套启用期间与之同步——
 * 启用新期间时原已启用期间自动回到未启用（演示口径：期间停用不影响已存在凭证）。
 */

/** 期间存储读取（缺失/损坏回种子） */
export function loadPeriods(): MockPeriod[] {
  return finMockLoad<MockPeriod[]>(FIN_MOCK_KEYS.periods, () => SEED_SETTINGS.periods);
}

function savePeriods(list: MockPeriod[]): void {
  finMockSave(FIN_MOCK_KEYS.periods, list);
}

/** 账套存储读取（仅用于启用期间同步；避免 periodApi→bookApi 循环依赖，直读存储键） */
function loadBookRaw(): MockBook {
  return finMockLoad<MockBook>(FIN_MOCK_KEYS.book, () => SEED_SETTINGS.book);
}

/**
 * 启用切换核心（无校验，调用方先把关）：把 id 设为唯一已启用期间——
 * 其余已启用期间回到未启用；账套启用期间跟随写为 id（账套-期间一致性，F-01）。
 * bookApi.updateBook 与 periodApi.enablePeriod 共用本函数，避免双写不一致。
 */
export function applyEnabledPeriod(id: string): void {
  const next = loadPeriods().map((p): MockPeriod => {
    if (p.id === id) {
      return { ...p, status: 'ENABLED' };
    }
    const status: MockPeriodStatus = p.status === 'ENABLED' ? 'NOT_STARTED' : p.status;
    return { ...p, status };
  });
  savePeriods(next);
  const book = loadBookRaw();
  if (book.enabledPeriod !== id) {
    finMockSave(FIN_MOCK_KEYS.book, { ...book, enabledPeriod: id, updatedAt: nowString() });
  }
}

/** 当前期间＝账套启用期间（唯一已启用期间，不变量保证二者一致；异常态回退首启/默认期间） */
export function currentEnabledPeriod(): string {
  const bookPeriod = loadBookRaw().enabledPeriod;
  const list = loadPeriods();
  const hit = list.find((p) => p.id === bookPeriod && p.status === 'ENABLED');
  if (hit) {
    return hit.yearMonth;
  }
  return list.find((p) => p.status === 'ENABLED')?.yearMonth ?? DEFAULT_PERIOD;
}

/** 期间列表（倒序＝新期间在前） */
export async function listPeriods(): Promise<ApiRes<MockPeriod[]>> {
  const list = [...loadPeriods()].sort((a, b) => b.id.localeCompare(a.id));
  return withDelay(list);
}

/** 启用期间（仅未启用期间可启用；已启用/已结账返回业务失败信封） */
export async function enablePeriod(id: string): Promise<ApiRes<MockPeriod>> {
  const list = loadPeriods();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) {
    return withDelayError('期间不存在或已被重置');
  }
  const hit = list[idx];
  if (hit.status !== 'NOT_STARTED') {
    return withDelayError('只有未启用的期间才能启用');
  }
  applyEnabledPeriod(id);
  return withDelay(loadPeriods().find((p) => p.id === id) as MockPeriod);
}
