import { dbGet, dbNextSeq, dbSet } from '../db';
import { nowString } from '../shared/clock';
import { fail, ok, paginate, replaceById, type BizResult, type Page } from '../shared/result';
import { roundAmount } from '../../shared/amount';
import { DEFAULT_PERIOD } from '../../shared/config';
import { entrySubjectIssue, subjectName } from '../../shared/subject';
import { formatVoucherNo } from '../../shared/voucherNo';
import { isBalanced } from '../../shared/voucherRules';
import type {
  MockVoucher,
  MockVoucherEntry,
  MockVoucherStatus,
  VoucherInput,
  VoucherQuery,
} from '../types';

/** 列表（倒序＝新号在前；period/status/keyword 过滤，keyword 摘要模糊；sourceType／sourceId 本期不参与过滤） */
export function listVouchers(query: VoucherQuery = {}): BizResult<Page<MockVoucher>> {
  let list = dbGet('vouchers');
  if (query.period) {
    list = list.filter((v) => v.period === query.period);
  }
  if (query.status) {
    list = list.filter((v) => v.status === query.status);
  }
  const kw = query.keyword?.trim();
  if (kw) {
    list = list.filter((v) => v.summary.includes(kw));
  }
  const sorted = [...list].sort((a, b) => Number(b.id) - Number(a.id));
  return ok(paginate(sorted, query.page, query.size));
}

/** 单张查询 */
export function getVoucher(id: string): BizResult<MockVoucher> {
  const hit = dbGet('vouchers').find((v) => v.id === id);
  return hit ? ok(hit) : fail('凭证不存在或已被重置');
}

/** 保存前置校验：分录非空 → 借贷平衡 → 记账科目（存在、未封存、末级）；通过返回回填后的分录 */
function validateInput(input: VoucherInput): BizResult<MockVoucherEntry[]> {
  if (!input.entries || input.entries.length === 0) {
    return fail('请至少录入一条分录');
  }
  if (!isBalanced(input.entries)) {
    return fail('借贷不平衡：合计借方必须等于合计贷方且大于 0');
  }
  // 记账科目校验（PR #17 F-02，仓库层强制）：科目必须存在、未封存、末级
  const subjects = dbGet('subjects');
  for (const e of input.entries) {
    const issue = entrySubjectIssue(subjects, e.subjectCode);
    if (issue) {
      return fail(issue);
    }
  }
  return ok(
    input.entries.map((e) => ({
      ...e,
      // 科目名按存储科目回填，防前端漏带冗余名
      subjectName: subjectName(subjects, e.subjectCode) ?? e.subjectName,
      debit: roundAmount(e.debit),
      credit: roundAmount(e.credit),
    })),
  );
}

/** 新建（草稿；借贷平衡校验不过返回业务失败） */
export function createVoucher(input: VoucherInput): BizResult<MockVoucher> {
  const checked = validateInput(input);
  if (!checked.ok) {
    return checked;
  }
  const entries = checked.data;
  const list = dbGet('vouchers');
  const now = nowString();
  const seq = dbNextSeq();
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
  dbSet('vouchers', [...list, created]);
  return ok(created);
}

/** 整体更新（仅 DRAFT 可改；id 来自路径参数，不认入参里的 id） */
export function updateVoucher(id: string, input: VoucherInput): BizResult<MockVoucher> {
  const checked = validateInput(input);
  if (!checked.ok) {
    return checked;
  }
  const list = dbGet('vouchers');
  const original = list.find((v) => v.id === id);
  if (!original) {
    return fail('凭证不存在或已被重置');
  }
  if (original.status !== 'DRAFT') {
    return fail('只有草稿状态的凭证才能修改');
  }
  const updated: MockVoucher = {
    ...original,
    period: input.period || DEFAULT_PERIOD,
    voucherDate: input.voucherDate,
    summary: input.summary,
    entries: checked.data,
    updatedAt: nowString(),
  };
  dbSet('vouchers', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 删除（仅 DRAFT） */
export function deleteVoucher(id: string): BizResult<boolean> {
  const list = dbGet('vouchers');
  const hit = list.find((v) => v.id === id);
  if (!hit) {
    return fail('凭证不存在或已被重置');
  }
  if (hit.status !== 'DRAFT') {
    return fail('只有草稿状态的凭证才能删除');
  }
  dbSet(
    'vouchers',
    list.filter((v) => v.id !== id),
  );
  return ok(true);
}

/** 状态流转：当前状态须为 from，否则业务失败 */
function transition(
  id: string,
  from: MockVoucherStatus,
  to: MockVoucherStatus,
): BizResult<MockVoucher> {
  const list = dbGet('vouchers');
  const hit = list.find((v) => v.id === id);
  if (!hit) {
    return fail('凭证不存在或已被重置');
  }
  if (hit.status !== from) {
    return fail(`状态不允许：当前「${hit.status}」只能从「${from}」流转到「${to}」`);
  }
  const updated: MockVoucher = { ...hit, status: to, updatedAt: nowString() };
  dbSet('vouchers', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 状态流转：DRAFT → APPROVED */
export function auditVoucher(id: string): BizResult<MockVoucher> {
  return transition(id, 'DRAFT', 'APPROVED');
}

/** 状态流转：APPROVED → DRAFT（反审核） */
export function unauditVoucher(id: string): BizResult<MockVoucher> {
  return transition(id, 'APPROVED', 'DRAFT');
}

/** 状态流转：APPROVED → POSTED */
export function postVoucher(id: string): BizResult<MockVoucher> {
  return transition(id, 'APPROVED', 'POSTED');
}

/** 状态流转：POSTED → 原单 REVERSED ＋ 生成红字冲销凭证（负向分录，voucherNo 带 -R 后缀） */
export function reverseVoucher(id: string): BizResult<MockVoucher> {
  const list = dbGet('vouchers');
  const original = list.find((v) => v.id === id);
  if (!original) {
    return fail('凭证不存在或已被重置');
  }
  if (original.status !== 'POSTED') {
    return fail('只有已过账的凭证才能红冲');
  }
  const now = nowString();
  const seq = dbNextSeq();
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
  dbSet('vouchers', [...(replaceById(list, id, flushed) ?? list), reversal]);
  return ok(flushed);
}
