import { DEFAULT_PERIOD } from '../constants';
import { SEED_SETTINGS } from '../constants/seedSettings';
import { FIN_MOCK_KEYS, finMockLoad, finMockSave } from './storage';
import { withDelay, withDelayError } from './mockApi';
import type { ApiRes, MockPeriod } from './types';

/**
 * 会计期间 API（P-03）。
 * 期间状态机：未启用 → 已启用 →（期末处理模块，未上线）已结账。
 * 结账/反结账/年结属期末处理域（P-18），本页只提供启用动作。
 */

/** 期间存储读取（缺失/损坏回种子） */
export function loadPeriods(): MockPeriod[] {
  return finMockLoad<MockPeriod[]>(FIN_MOCK_KEYS.periods, () => SEED_SETTINGS.periods);
}

function savePeriods(list: MockPeriod[]): void {
  finMockSave(FIN_MOCK_KEYS.periods, list);
}

/** 当前已启用期间（无则回退默认期间常量；工作台统计与列表默认值共用） */
export function currentEnabledPeriod(): string {
  return loadPeriods().find((p) => p.status === 'ENABLED')?.yearMonth ?? DEFAULT_PERIOD;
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
  const updated: MockPeriod = { ...hit, status: 'ENABLED' };
  const next = [...list];
  next[idx] = updated;
  savePeriods(next);
  return withDelay(updated);
}
