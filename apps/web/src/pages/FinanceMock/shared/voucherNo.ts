/** 发号格式：记-${seq 4 位} */
export function formatVoucherNo(seq: number): string {
  return `记-${String(seq).padStart(4, '0')}`;
}
