import type { MockVoucherStatus } from '../services/types';

/** localStorage 键命名空间前缀 */
export const FIN_MOCK_NS = 'finMock.';

/** 种子版本：种子结构演进时升级触发重灌 */
export const FIN_MOCK_SEED_VERSION = 1;

/** 默认会计期间 */
export const DEFAULT_PERIOD = '2026-12';

/** 凭证状态 → 中文标签 */
export const VOUCHER_STATUS_LABELS: Record<MockVoucherStatus, string> = {
  DRAFT: '草稿',
  APPROVED: '已审核',
  POSTED: '已过账',
  REVERSED: '已红冲',
};

/** 凭证状态可选值（下拉用） */
export const VOUCHER_STATUS_OPTIONS = (
  Object.keys(VOUCHER_STATUS_LABELS) as MockVoucherStatus[]
).map((value) => ({ value, label: VOUCHER_STATUS_LABELS[value] }));

/** 状态字典色（Badge/Tag 用） */
export const VOUCHER_STATUS_COLORS: Record<MockVoucherStatus, string> = {
  DRAFT: 'default',
  APPROVED: 'processing',
  POSTED: 'success',
  REVERSED: 'error',
};

/** 发号格式：记-${seq 4 位} */
export function formatVoucherNo(seq: number): string {
  return `记-${String(seq).padStart(4, '0')}`;
}

/** 金额归一到两位小数 */
export function roundAmount(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}
