import { roundAmount } from './amount';

/** 样例借方合计 */
export function demoDebitTotal(
  entries: readonly { direction: string; demoAmount?: number }[],
): number {
  return roundAmount(
    entries
      .filter((e) => e.direction === 'DEBIT')
      .reduce((s, e) => s + Number(e.demoAmount ?? 0), 0),
  );
}

/** 样例贷方合计 */
export function demoCreditTotal(
  entries: readonly { direction: string; demoAmount?: number }[],
): number {
  return roundAmount(
    entries
      .filter((e) => e.direction === 'CREDIT')
      .reduce((s, e) => s + Number(e.demoAmount ?? 0), 0),
  );
}
