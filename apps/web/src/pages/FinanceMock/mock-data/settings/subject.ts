import { dbGet, dbSet } from '../db';
import { isLeafSubject, parseSubjectLevel } from '../../shared/subject';
import { fail, ok, paginate, replaceById, type BizResult, type Page } from '../shared/result';
import type { MockSubject, MockSubjectCategory, SubjectInput } from '../types';

/**
 * 会计科目仓库（P-04）。删除校验需要读凭证集合（已使用科目不能删除），
 * 直接经内存基座只读凭证键，不 import 凭证仓库（避免仓库层互相依赖成环）。
 */

/** 科目列表查询入参（分页＋过滤） */
export interface SubjectQuery {
  page?: number;
  size?: number;
  category?: MockSubjectCategory;
  /** true 仅封存 / false 仅未封存 / 不传全部 */
  sealed?: boolean;
  /** 编码/名称模糊 */
  keyword?: string;
}

/** 科目列表（编码升序；keyword 编码/名称模糊、category、sealed 过滤） */
export function listSubjects(query: SubjectQuery = {}): BizResult<Page<MockSubject>> {
  let list = dbGet('subjects');
  if (query.category) {
    list = list.filter((s) => s.category === query.category);
  }
  if (query.sealed !== undefined) {
    list = list.filter((s) => s.sealed === query.sealed);
  }
  const kw = query.keyword?.trim();
  if (kw) {
    list = list.filter((s) => s.code.includes(kw) || s.name.includes(kw));
  }
  const sorted = [...list].sort((a, b) => a.code.localeCompare(b.code));
  return ok(paginate(sorted, query.page, query.size));
}

/** 新增科目：级次按 4-2-2-2 推导；编码重复/上级缺失/上级封存都拦截 */
export function createSubject(input: SubjectInput): BizResult<MockSubject> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!name) {
    return fail('请输入科目名称');
  }
  const list = dbGet('subjects');
  const parsed = parseSubjectLevel(code);
  if (!parsed) {
    return fail('科目编码必须是纯数字，且符合级次规则（4 位起，每级 +2 位，最长四级）');
  }
  if (list.some((s) => s.code === code)) {
    return fail(`科目编码 ${code} 已存在`);
  }
  if (parsed.parentCode) {
    const parent = list.find((s) => s.code === parsed.parentCode);
    if (!parent) {
      return fail(`上级科目 ${parsed.parentCode} 不存在`);
    }
    if (parent.sealed) {
      return fail(`上级科目 ${parsed.parentCode} 已封存，不能在其下新增科目`);
    }
  }
  const created: MockSubject = {
    id: code,
    code,
    name,
    level: parsed.level,
    parentCode: parsed.parentCode,
    category: input.category,
    direction: input.direction,
    isCash: input.isCash,
    isProfitLoss: input.isProfitLoss,
    auxDimensions: input.auxDimensions,
    sealed: false,
  };
  dbSet('subjects', [...list, created]);
  return ok(created);
}

/** 编辑科目（编辑时编码不可改） */
export function updateSubject(id: string, input: SubjectInput): BizResult<MockSubject> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!name) {
    return fail('请输入科目名称');
  }
  const list = dbGet('subjects');
  const original = list.find((s) => s.id === id);
  if (!original) {
    return fail('科目不存在或已被重置');
  }
  if (original.code !== code) {
    return fail('科目编码不可修改');
  }
  const updated: MockSubject = {
    ...original,
    name,
    category: input.category,
    direction: input.direction,
    isCash: input.isCash,
    isProfitLoss: input.isProfitLoss,
    auxDimensions: input.auxDimensions,
  };
  dbSet('subjects', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 删除科目：仅末级且未被任何凭证分录引用的科目可删除；已使用科目提示封存 */
export function deleteSubject(code: string): BizResult<boolean> {
  const list = dbGet('subjects');
  if (!list.some((s) => s.code === code)) {
    return fail('科目不存在或已被重置');
  }
  if (!isLeafSubject(list, code)) {
    return fail('存在下级科目，不能删除');
  }
  const used = dbGet('vouchers').some((v) => v.entries.some((e) => e.subjectCode === code));
  if (used) {
    return fail('科目已被凭证使用，不能删除，只能封存');
  }
  dbSet(
    'subjects',
    list.filter((s) => s.code !== code),
  );
  return ok(true);
}

/** 封存/解封科目（封存后不可记账，凭证科目选择不再出现） */
export function sealSubject(code: string, sealed: boolean): BizResult<MockSubject> {
  const list = dbGet('subjects');
  const original = list.find((s) => s.code === code);
  if (!original) {
    return fail('科目不存在或已被重置');
  }
  const updated: MockSubject = { ...original, sealed };
  dbSet(
    'subjects',
    list.map((s) => (s.code === code ? updated : s)),
  );
  return ok(updated);
}
