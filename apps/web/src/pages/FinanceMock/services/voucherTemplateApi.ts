import { roundAmount } from '../constants';
import { SEED_VOUCHER_TEMPLATES } from '../mock-data/seeds/seedVoucherTemplates';
import { FIN_MOCK_KEYS, finMockLoad, finMockSave } from './storage';
import { nowString, withDelay, withDelayError } from './mockApi';
import { entrySubjectIssue, loadSubjects } from './subjectApi';
import type {
  ApiRes,
  MockTemplateEntry,
  MockVoucherTemplate,
  VoucherTemplateFilter,
  VoucherTemplateInput,
} from './types';

/**
 * 凭证模板 API（P-09）。
 * 模板用于快速录入与单据生成凭证（生成联动在后续批次，D2 §6.4）；
 * 试算规则＝样例借方合计必须等于贷方合计且大于 0（演示假设，需求 v1 §4.3）。
 */

/** 模板存储读取（缺失/损坏回种子） */
export function loadTemplates(): MockVoucherTemplate[] {
  return finMockLoad<MockVoucherTemplate[]>(
    FIN_MOCK_KEYS.voucherTemplates,
    () => SEED_VOUCHER_TEMPLATES,
  );
}

function saveTemplates(list: MockVoucherTemplate[]): void {
  finMockSave(FIN_MOCK_KEYS.voucherTemplates, list);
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
export async function listTemplates(
  filter?: VoucherTemplateFilter,
): Promise<ApiRes<MockVoucherTemplate[]>> {
  let list = loadTemplates();
  const applicableType = filter?.applicableType;
  if (applicableType) {
    list = list.filter((t) => t.applicableTypes.includes(applicableType));
  }
  if (filter?.keyword) {
    const kw = filter.keyword.trim();
    if (kw) {
      list = list.filter((t) => t.code.includes(kw) || t.name.includes(kw));
    }
  }
  list = [...list].sort((a, b) => a.code.localeCompare(b.code));
  return withDelay(list);
}

/** 模板详情 */
export async function getTemplate(id: string): Promise<ApiRes<MockVoucherTemplate | undefined>> {
  const hit = loadTemplates().find((t) => t.id === id);
  return withDelay(hit);
}

/** 新增或编辑模板（试算不过不能保存；科目编码回填冗余名） */
/**
 * 模板分录校验（PR #17 F-02＋样例金额有效性）：返回 null＝通过；否则返回失败文案。
 * 独立成函数以控制 saveTemplate 的认知复杂度（S3776）。
 */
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
  // 记账科目校验（服务层强制）：科目必须存在、未封存、末级
  for (const e of entries) {
    const issue = entrySubjectIssue(e.subjectCode);
    if (issue) {
      return issue;
    }
  }
  return null;
}

export async function saveTemplate(
  input: VoucherTemplateInput,
): Promise<ApiRes<MockVoucherTemplate>> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!code) {
    return withDelayError('请输入模板编码');
  }
  if (!name) {
    return withDelayError('请输入模板名称');
  }
  if (!input.applicableTypes || input.applicableTypes.length === 0) {
    return withDelayError('请至少选择一种适用单据类型');
  }
  const entries = input.entries ?? [];
  if (entries.length === 0) {
    return withDelayError('请至少录入一条模板分录');
  }
  const entryIssue = validateTemplateEntries(entries);
  if (entryIssue) {
    return withDelayError(entryIssue);
  }
  const subjects = loadSubjects();
  const debit = demoDebitTotal(entries);
  const credit = demoCreditTotal(entries);
  if (debit !== credit || debit <= 0) {
    return withDelayError('模板试算不通过：样例借方合计必须等于贷方合计且大于 0');
  }
  const list = loadTemplates();
  const now = nowString();
  const normalizedEntries: MockTemplateEntry[] = entries.map((e) => ({
    ...e,
    subjectName: subjects.find((s) => s.code === e.subjectCode)?.name ?? e.subjectName,
    amountExpr: e.amountExpr.trim(),
    summaryExpr: e.summaryExpr?.trim() || undefined,
    auxDimension: e.auxDimension || undefined,
    demoAmount: roundAmount(Number(e.demoAmount ?? 0)),
  }));
  if (input.id) {
    const idx = list.findIndex((t) => t.id === input.id);
    if (idx < 0) {
      return withDelayError('模板不存在或已被重置');
    }
    if (list.some((t) => t.id !== input.id && t.code === code)) {
      return withDelayError(`模板编码 ${code} 已存在`);
    }
    const updated: MockVoucherTemplate = {
      ...list[idx],
      code,
      name,
      applicableTypes: input.applicableTypes,
      entries: normalizedEntries,
      updatedAt: now,
    };
    const next = [...list];
    next[idx] = updated;
    saveTemplates(next);
    return withDelay(updated);
  }
  if (list.some((t) => t.code === code)) {
    return withDelayError(`模板编码 ${code} 已存在`);
  }
  const created: MockVoucherTemplate = {
    id: code,
    code,
    name,
    applicableTypes: input.applicableTypes,
    entries: normalizedEntries,
    createdAt: now,
    updatedAt: now,
  };
  saveTemplates([...list, created]);
  return withDelay(created);
}

/** 删除模板 */
export async function deleteTemplate(id: string): Promise<ApiRes<boolean>> {
  const list = loadTemplates();
  if (!list.some((t) => t.id === id)) {
    return withDelayError('模板不存在或已被重置');
  }
  saveTemplates(list.filter((t) => t.id !== id));
  return withDelay(true);
}
