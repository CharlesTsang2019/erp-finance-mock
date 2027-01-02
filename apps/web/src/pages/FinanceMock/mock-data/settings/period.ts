import { dbGet, dbSet } from '../db';
import { nowString } from '../shared/clock';
import { fail, ok, paginate, type BizResult, type Page } from '../shared/result';
import type { MockPeriod, MockPeriodStatus } from '../types';

/**
 * 会计期间仓库（P-03）。期间状态机：未启用 → 已启用 →（期末处理模块，未上线）已结账。
 * 不变量：全程至多一个已启用期间，且账套启用期间与之同步——
 * 启用新期间时原已启用期间自动回到未启用（期间停用不影响已存在凭证）。
 */

/** 期间列表查询入参（分页） */
export interface PeriodQuery {
  page?: number;
  size?: number;
}

/** 启用切换核心（无校验，调用方先把关）：把 id 设为唯一已启用期间——
 * 其余已启用期间回到未启用；账套启用期间跟随写为 id。book.updateBook 与 enablePeriod 共用本函数。 */
export function applyEnabledPeriod(id: string): void {
  const next = dbGet('periods').map((p): MockPeriod => {
    if (p.id === id) {
      return { ...p, status: 'ENABLED' };
    }
    const status: MockPeriodStatus = p.status === 'ENABLED' ? 'NOT_STARTED' : p.status;
    return { ...p, status };
  });
  dbSet('periods', next);
  const book = dbGet('book');
  if (book.enabledPeriod !== id) {
    dbSet('book', { ...book, enabledPeriod: id, updatedAt: nowString() });
  }
}

/** 期间列表（倒序＝新期间在前） */
export function listPeriods(query: PeriodQuery = {}): BizResult<Page<MockPeriod>> {
  const sorted = [...dbGet('periods')].sort((a, b) => b.id.localeCompare(a.id));
  return ok(paginate(sorted, query.page, query.size));
}

/** 启用期间（仅未启用期间可启用；已启用/已结账返回业务失败） */
export function enablePeriod(id: string): BizResult<MockPeriod> {
  const list = dbGet('periods');
  const hit = list.find((p) => p.id === id);
  if (!hit) {
    return fail('期间不存在或已被重置');
  }
  if (hit.status !== 'NOT_STARTED') {
    return fail('只有未启用的期间才能启用');
  }
  applyEnabledPeriod(id);
  return ok({ ...hit, status: 'ENABLED' });
}
