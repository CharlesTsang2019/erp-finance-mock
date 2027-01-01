import { SEED_SETTINGS } from '../mock-data/seeds/seedSettings';
import { FIN_MOCK_KEYS, finMockLoad, finMockSave } from './storage';
import { nowString, withDelay, withDelayError } from './mockApi';
import { applyEnabledPeriod, loadPeriods } from './periodApi';
import type { ApiRes, BookInput, MockBook } from './types';

/**
 * 账套参数 API（P-02）。单账套演示（需求 v1 §5.1：一期只建演示公司一个账套）；
 * 制审分离与现金流量项目必填为强制参数，不开放编辑。
 * 账套-期间一致性（PR #17 F-01）：启用期间变更时自动启用目标期间并停用原期间
 * （选择未启用期间＝隐式启用，选择已结账期间被拒），全程维持「唯一已启用期间＝账套启用期间」。
 */

/** 账套存储读取（缺失/损坏回种子） */
export function loadBook(): MockBook {
  return finMockLoad<MockBook>(FIN_MOCK_KEYS.book, () => SEED_SETTINGS.book);
}

/** 账套参数查询 */
export async function getBook(): Promise<ApiRes<MockBook>> {
  return withDelay(loadBook());
}

/** 更新账套参数（启用期间必须已存在且未结账；变更即启用切换） */
export async function updateBook(input: BookInput): Promise<ApiRes<MockBook>> {
  const original = loadBook();
  if (input.enabledPeriod && input.enabledPeriod !== original.enabledPeriod) {
    const period = loadPeriods().find((p) => p.id === input.enabledPeriod);
    if (!period) {
      return withDelayError('启用期间不存在，请先在会计期间中生成');
    }
    if (period.status === 'CLOSED') {
      return withDelayError('已结账期间不能设为启用期间');
    }
    applyEnabledPeriod(input.enabledPeriod);
  }
  const updated: MockBook = { ...loadBook(), ...input, updatedAt: nowString() };
  finMockSave(FIN_MOCK_KEYS.book, updated);
  return withDelay(updated);
}
