/** 金额归一到两位小数 */
export function roundAmount(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}
