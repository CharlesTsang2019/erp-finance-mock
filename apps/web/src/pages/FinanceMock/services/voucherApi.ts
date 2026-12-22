import { DEFAULT_PERIOD, formatVoucherNo, roundAmount } from '../constants';
import { SUBJECT_MAP } from '../components/MockSubjectSelect';
import { FIN_MOCK_KEYS, finMockLoad, finMockNextSeq, finMockSave } from './storage';
import { withDelay, withDelayError } from './mockApi';
import type { ApiRes, MockVoucher, MockVoucherStatus, VoucherFilter, VoucherInput } from './types';
import { SEED_VOUCHERS } from '../constants/seedVouchers';

/** 种子已占用的最大号（种子重灌时同步发号计数，防新凭证与种子重号） */
const SEED_MAX_SEQ = Math.max(...SEED_VOUCHERS.map((v) => Number(v.id)));

/** 发号计数低于种子最大号时抬到种子最大号（已更大则保留，防重号） */
function syncSeqWithSeeds(): void {
  const current = Number(localStorage.getItem(FIN_MOCK_KEYS.seq)) || 0;
  if (current < SEED_MAX_SEQ) {
    finMockSave(FIN_MOCK_KEYS.seq, SEED_MAX_SEQ);
  }
}

function loadVouchers(): MockVoucher[] {
  // seed 函数只在键缺失/损坏（种子重灌时机）时执行
  return finMockLoad<MockVoucher[]>(FIN_MOCK_KEYS.vouchers, () => {
    syncSeqWithSeeds();
    return SEED_VOUCHERS;
  });
}

function saveVouchers(list: MockVoucher[]): void {
  finMockSave(FIN_MOCK_KEYS.vouchers, list);
}

function nowString(): string {
  // 演示模块固定本地时区语义，格式 YYYY-MM-DD HH:mm:ss
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(
    d.getMinutes(),
  )}:${p(d.getSeconds())}`;
}

/** 借贷平衡：合计借 == 合计贷 且 > 0（金额两位小数） */
export function isBalanced(entries: MockVoucher['entries']): boolean {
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

/** 列表（倒序＝新号在前；period/status/keyword 过滤，keyword 摘要模糊） */
export async function listVouchers(filter?: VoucherFilter): Promise<ApiRes<MockVoucher[]>> {
  let list = loadVouchers();
  if (filter?.period) {
    list = list.filter((v) => v.period === filter.period);
  }
  if (filter?.status) {
    list = list.filter((v) => v.status === filter.status);
  }
  if (filter?.keyword) {
    const kw = filter.keyword.trim();
    if (kw) {
      list = list.filter((v) => v.summary.includes(kw));
    }
  }
  list = [...list].sort((a, b) => Number(b.id) - Number(a.id));
  return withDelay(list);
}

/** 单张查询 */
export async function getVoucher(id: string): Promise<ApiRes<MockVoucher | undefined>> {
  const hit = loadVouchers().find((v) => v.id === id);
  return withDelay(hit);
}

/** 新建或整体更新（更新仅 DRAFT 可改；借贷平衡校验不过返回 code 500 信封） */
export async function saveVoucher(input: VoucherInput): Promise<ApiRes<MockVoucher>> {
  if (!input.entries || input.entries.length === 0) {
    return withDelayError('请至少录入一条分录');
  }
  if (!isBalanced(input.entries)) {
    return withDelayError('借贷不平衡：合计借方必须等于合计贷方且大于 0');
  }
  const list = loadVouchers();
  const now = nowString();
  const entries = input.entries.map((e) => ({
    ...e,
    // 科目名按种子回填，防前端漏带冗余名
    subjectName: SUBJECT_MAP[e.subjectCode]?.name ?? e.subjectName,
    debit: roundAmount(e.debit),
    credit: roundAmount(e.credit),
  }));
  if (input.id) {
    const idx = list.findIndex((v) => v.id === input.id);
    if (idx < 0) {
      return withDelayError('凭证不存在或已被重置');
    }
    const original = list[idx];
    if (original.status !== 'DRAFT') {
      return withDelayError('只有草稿状态的凭证才能修改');
    }
    const updated: MockVoucher = {
      ...original,
      period: input.period || DEFAULT_PERIOD,
      voucherDate: input.voucherDate,
      summary: input.summary,
      entries,
      updatedAt: now,
    };
    const next = [...list];
    next[idx] = updated;
    saveVouchers(next);
    return withDelay(updated);
  }
  const seq = finMockNextSeq();
  const created: MockVoucher = {
    id: String(seq),
    voucherNo: formatVoucherNo(seq),
    period: input.period || DEFAULT_PERIOD,
    voucherDate: input.voucherDate,
    status: 'DRAFT',
    summary: input.summary,
    entries,
    createdAt: now,
    updatedAt: now,
  };
  saveVouchers([...list, created]);
  return withDelay(created);
}

/** 删除（仅 DRAFT） */
export async function deleteVoucher(id: string): Promise<ApiRes<boolean>> {
  const list = loadVouchers();
  const hit = list.find((v) => v.id === id);
  if (!hit) {
    return withDelayError('凭证不存在或已被重置');
  }
  if (hit.status !== 'DRAFT') {
    return withDelayError('只有草稿状态的凭证才能删除');
  }
  saveVouchers(list.filter((v) => v.id !== id));
  return withDelay(true);
}

async function transition(
  id: string,
  from: MockVoucherStatus,
  to: MockVoucherStatus,
): Promise<ApiRes<MockVoucher>> {
  const list = loadVouchers();
  const idx = list.findIndex((v) => v.id === id);
  if (idx < 0) {
    return withDelayError('凭证不存在或已被重置');
  }
  const hit = list[idx];
  if (hit.status !== from) {
    return withDelayError(`状态不允许：当前「${hit.status}」只能从「${from}」流转到「${to}」`);
  }
  const updated: MockVoucher = { ...hit, status: to, updatedAt: nowString() };
  const next = [...list];
  next[idx] = updated;
  saveVouchers(next);
  return withDelay(updated);
}

/** 状态流转：DRAFT → APPROVED */
export async function auditVoucher(id: string): Promise<ApiRes<MockVoucher>> {
  return transition(id, 'DRAFT', 'APPROVED');
}

/** 状态流转：APPROVED → POSTED */
export async function postVoucher(id: string): Promise<ApiRes<MockVoucher>> {
  return transition(id, 'APPROVED', 'POSTED');
}

/** 状态流转：POSTED → 原单 REVERSED ＋ 生成红字冲销凭证（负向分录，voucherNo 带 -R 后缀） */
export async function reverseVoucher(id: string): Promise<ApiRes<MockVoucher>> {
  const list = loadVouchers();
  const idx = list.findIndex((v) => v.id === id);
  if (idx < 0) {
    return withDelayError('凭证不存在或已被重置');
  }
  const original = list[idx];
  if (original.status !== 'POSTED') {
    return withDelayError('只有已过账的凭证才能红冲');
  }
  const now = nowString();
  const seq = finMockNextSeq();
  const reversal: MockVoucher = {
    id: String(seq),
    voucherNo: `${original.voucherNo}-R`,
    period: original.period,
    voucherDate: original.voucherDate,
    status: 'POSTED',
    summary: `红字冲销：${original.summary}`,
    entries: original.entries.map((e, i) => ({
      ...e,
      id: `${seq}-e${i + 1}`,
      debit: -e.debit,
      credit: -e.credit,
    })),
    createdAt: now,
    updatedAt: now,
  };
  const flushed: MockVoucher = { ...original, status: 'REVERSED', updatedAt: now };
  const next = [...list];
  next[idx] = flushed;
  next.push(reversal);
  saveVouchers(next);
  return withDelay(flushed);
}
