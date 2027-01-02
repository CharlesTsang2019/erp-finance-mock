import { dbGet, dbSet } from '../db';
import { roundAmount } from '../../shared/amount';
import { entrySubjectIssue } from '../../shared/subject';
import { nowString } from '../shared/clock';
import {
  fail,
  ok,
  paginate,
  replaceById,
  withoutId,
  type BizResult,
  type Page,
} from '../shared/result';
import type {
  MockDocType,
  MockTemplateEntry,
  MockVoucherTemplate,
  VoucherTemplateInput,
} from '../types';

/**
 * 凭证模板仓库（P-09）。
 * 试算规则＝样例借方合计必须等于贷方合计且大于 0（演示假设）。
 */

/** 模板列表查询入参（分页＋过滤） */
export interface VoucherTemplateQuery {
  page?: number;
  size?: number;
  /** 编码/名称模糊 */
  keyword?: string;
  /** 适用单据类型过滤 */
  applicableType?: MockDocType;
}

/** 样例借方合计 */
export function demoDebitTotal(entries: MockTemplateEntry[]): number {
  return roundAmount(
    entries
      .filter((e) => e.direction === 'DEBIT')
      .reduce((s, e) => s + Number(e.demoAmount ?? 0), 0),
  );
}

/** 样例贷方合计 */
export function demoCreditTotal(entries: MockTemplateEntry[]): number {
  return roundAmount(
    entries
      .filter((e) => e.direction === 'CREDIT')
      .reduce((s, e) => s + Number(e.demoAmount ?? 0), 0),
  );
}

/** 模板列表（编码升序；keyword 编码/名称模糊、applicableType 过滤） */
export function listVoucherTemplates(
  query: VoucherTemplateQuery = {},
): BizResult<Page<MockVoucherTemplate>> {
  let list = dbGet('voucherTemplates');
  const applicableType = query.applicableType;
  if (applicableType) {
    list = list.filter((t) => t.applicableTypes.includes(applicableType));
  }
  const kw = query.keyword?.trim();
  if (kw) {
    list = list.filter((t) => t.code.includes(kw) || t.name.includes(kw));
  }
  const sorted = [...list].sort((a, b) => a.code.localeCompare(b.code));
  return ok(paginate(sorted, query.page, query.size));
}

/** 模板分录校验（记账科目强制＋样例金额有效性）：返回 null＝通过；否则返回失败文案 */
function validateTemplateEntries(entries: MockTemplateEntry[]): string | null {
  if (entries.some((e) => !e.subjectCode)) {
    return '每条模板分录都必须选择科目';
  }
  if (entries.some((e) => !e.amountExpr?.trim())) {
    return '每条模板分录都必须填写金额公式';
  }
  if (entries.some((e) => !Number.isFinite(Number(e.demoAmount)) || Number(e.demoAmount) < 0)) {
    return '样例金额必须是大于等于 0 的数字';
  }
  // 记账科目校验（仓库层强制）：科目必须存在、未封存、末级
  for (const e of entries) {
    const issue = entrySubjectIssue(dbGet('subjects'), e.subjectCode);
    if (issue) {
      return issue;
    }
  }
  return null;
}

/** 模板保存公共校验（必填／分录／试算）并产出规范化分录（新增与编辑共用同一口径） */
function resolveTemplateInput(
  input: VoucherTemplateInput,
): BizResult<{ code: string; name: string; normalizedEntries: MockTemplateEntry[] }> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!code) {
    return fail('请输入模板编码');
  }
  if (!name) {
    return fail('请输入模板名称');
  }
  if (!input.applicableTypes || input.applicableTypes.length === 0) {
    return fail('请至少选择一种适用单据类型');
  }
  const entries = input.entries ?? [];
  if (entries.length === 0) {
    return fail('请至少录入一条模板分录');
  }
  const entryIssue = validateTemplateEntries(entries);
  if (entryIssue) {
    return fail(entryIssue);
  }
  const subjects = dbGet('subjects');
  const debit = demoDebitTotal(entries);
  const credit = demoCreditTotal(entries);
  if (debit !== credit || debit <= 0) {
    return fail('模板试算不通过：样例借方合计必须等于贷方合计且大于 0');
  }
  const normalizedEntries: MockTemplateEntry[] = entries.map((e) => ({
    ...e,
    subjectName: subjects.find((s) => s.code === e.subjectCode)?.name ?? e.subjectName,
    amountExpr: e.amountExpr.trim(),
    summaryExpr: e.summaryExpr?.trim() || undefined,
    auxDimension: e.auxDimension || undefined,
    demoAmount: roundAmount(Number(e.demoAmount ?? 0)),
  }));
  return ok({ code, name, normalizedEntries });
}

/** 新增模板（试算不过不能保存；科目冗余名回填；编码全局唯一） */
export function createVoucherTemplate(input: VoucherTemplateInput): BizResult<MockVoucherTemplate> {
  const resolved = resolveTemplateInput(input);
  if (!resolved.ok) {
    return resolved;
  }
  const { code, name, normalizedEntries } = resolved.data;
  const list = dbGet('voucherTemplates');
  if (list.some((t) => t.code === code)) {
    return fail(`模板编码 ${code} 已存在`);
  }
  const now = nowString();
  const created: MockVoucherTemplate = {
    id: code,
    code,
    name,
    applicableTypes: input.applicableTypes,
    entries: normalizedEntries,
    createdAt: now,
    updatedAt: now,
  };
  dbSet('voucherTemplates', [...list, created]);
  return ok(created);
}

/** 编辑模板（试算不过不能保存；编码不可与他人重复） */
export function updateVoucherTemplate(
  id: string,
  input: VoucherTemplateInput,
): BizResult<MockVoucherTemplate> {
  const resolved = resolveTemplateInput(input);
  if (!resolved.ok) {
    return resolved;
  }
  const { code, name, normalizedEntries } = resolved.data;
  const list = dbGet('voucherTemplates');
  const original = list.find((t) => t.id === id);
  if (!original) {
    return fail('模板不存在或已被重置');
  }
  if (list.some((t) => t.id !== id && t.code === code)) {
    return fail(`模板编码 ${code} 已存在`);
  }
  const updated: MockVoucherTemplate = {
    ...original,
    code,
    name,
    applicableTypes: input.applicableTypes,
    entries: normalizedEntries,
    updatedAt: nowString(),
  };
  dbSet('voucherTemplates', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 删除模板 */
export function deleteVoucherTemplate(id: string): BizResult<boolean> {
  const list = dbGet('voucherTemplates');
  if (!list.some((t) => t.id === id)) {
    return fail('模板不存在或已被重置');
  }
  dbSet('voucherTemplates', withoutId(list, id));
  return ok(true);
}
