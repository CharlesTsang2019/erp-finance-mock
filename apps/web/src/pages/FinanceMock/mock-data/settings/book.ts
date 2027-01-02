import { dbGet, dbSet } from '../db';
import { nowString } from '../shared/clock';
import { fail, ok, type BizResult } from '../shared/result';
import type { BookInput, MockBook } from '../types';
import { applyEnabledPeriod } from './period';

/**
 * 账套参数仓库（P-02）。单账套演示：制审分离与现金流量项目必填为强制参数，不开放编辑。
 * 账套-期间一致性：启用期间变更时自动启用目标期间并停用原期间，
 * 全程维持「唯一已启用期间＝账套启用期间」。
 */

/** 账套参数查询 */
export function getBook(): BizResult<MockBook> {
  return ok(dbGet('book'));
}

/** 更新账套参数（启用期间必须已存在且未结账；变更即启用切换） */
export function updateBook(input: BookInput): BizResult<MockBook> {
  const original = dbGet('book');
  if (input.enabledPeriod && input.enabledPeriod !== original.enabledPeriod) {
    const period = dbGet('periods').find((p) => p.id === input.enabledPeriod);
    if (!period) {
      return fail('启用期间不存在，请先在会计期间中生成');
    }
    if (period.status === 'CLOSED') {
      return fail('已结账期间不能设为启用期间');
    }
    applyEnabledPeriod(input.enabledPeriod);
  }
  const updated: MockBook = { ...dbGet('book'), ...input, updatedAt: nowString() };
  dbSet('book', updated);
  return ok(updated);
}
