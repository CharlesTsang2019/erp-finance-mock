import { SEED_SETTINGS } from '../constants/seedSettings';
import { FIN_MOCK_KEYS, finMockLoad, finMockSave } from './storage';
import { nowString, withDelay, withDelayError } from './mockApi';
import { loadPeriods } from './periodApi';
import type { ApiRes, BookInput, MockBook } from './types';

/**
 * 账套参数 API（P-02）。单账套演示（需求 v1 §5.1：一期只建演示公司一个账套）；
 * 制审分离与现金流量项目必填为强制参数，不开放编辑。
 */

/** 账套存储读取（缺失/损坏回种子） */
export function loadBook(): MockBook {
  return finMockLoad<MockBook>(FIN_MOCK_KEYS.book, () => SEED_SETTINGS.book);
}

/** 账套参数查询 */
export async function getBook(): Promise<ApiRes<MockBook>> {
  return withDelay(loadBook());
}

/** 更新账套参数（启用期间必须是已存在且未结账的期间） */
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
  }
  const updated: MockBook = { ...original, ...input, updatedAt: nowString() };
  finMockSave(FIN_MOCK_KEYS.book, updated);
  return withDelay(updated);
}
