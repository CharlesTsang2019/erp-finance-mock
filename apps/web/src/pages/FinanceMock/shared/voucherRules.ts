import { roundAmount } from './amount';

/** 借贷平衡：合计借 == 合计贷 且 > 0（金额两位小数） */
export function isBalanced(entries: readonly { debit: number; credit: number }[]): boolean {
  let debit = 0;
  let credit = 0;
  entries.forEach((e) => {
    debit += roundAmount(e.debit);
    credit += roundAmount(e.credit);
  });
  debit = roundAmount(debit);
  credit = roundAmount(credit);
  return debit === credit && debit > 0;
}
