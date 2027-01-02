import { dbGet, dbSet } from '../db';
import {
  fail,
  ok,
  paginate,
  replaceById,
  withoutId,
  type BizResult,
  type Page,
} from '../shared/result';
import type { MockCashFlowCategory, MockCashFlowItem, CashFlowItemInput } from '../types';

/** 现金流量项目仓库（P-08）。 */

/** 现金流量项目列表查询入参（分页＋过滤） */
export interface CashFlowItemQuery {
  page?: number;
  size?: number;
  category?: MockCashFlowCategory;
  /** 编码/名称模糊 */
  keyword?: string;
}

/** 现金流量项目列表（编码升序；类别过滤＋编码/名称模糊） */
export function listCashFlowItems(
  query: CashFlowItemQuery = {},
): BizResult<Page<MockCashFlowItem>> {
  let list = dbGet('cashFlowItems');
  if (query.category) {
    list = list.filter((c) => c.category === query.category);
  }
  const kw = query.keyword?.trim();
  if (kw) {
    list = list.filter((c) => c.code.includes(kw) || c.name.includes(kw));
  }
  const sorted = [...list].sort((a, b) => a.code.localeCompare(b.code));
  return ok(paginate(sorted, query.page, query.size));
}

/** 新增现金流量项目（编码全局唯一） */
export function createCashFlowItem(input: CashFlowItemInput): BizResult<MockCashFlowItem> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!code) {
    return fail('请输入项目编码');
  }
  if (!name) {
    return fail('请输入项目名称');
  }
  const list = dbGet('cashFlowItems');
  if (list.some((c) => c.code === code)) {
    return fail(`项目编码 ${code} 已存在`);
  }
  const created: MockCashFlowItem = { id: code, code, name, category: input.category };
  dbSet('cashFlowItems', [...list, created]);
  return ok(created);
}

/** 编辑现金流量项目（编码全局唯一） */
export function updateCashFlowItem(
  id: string,
  input: CashFlowItemInput,
): BizResult<MockCashFlowItem> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!code) {
    return fail('请输入项目编码');
  }
  if (!name) {
    return fail('请输入项目名称');
  }
  const list = dbGet('cashFlowItems');
  const original = list.find((c) => c.id === id);
  if (!original) {
    return fail('项目不存在或已被重置');
  }
  if (list.some((c) => c.id !== id && c.code === code)) {
    return fail(`项目编码 ${code} 已存在`);
  }
  const updated: MockCashFlowItem = { ...original, code, name, category: input.category };
  dbSet('cashFlowItems', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 删除现金流量项目 */
export function deleteCashFlowItem(id: string): BizResult<boolean> {
  const list = dbGet('cashFlowItems');
  if (!list.some((c) => c.id === id)) {
    return fail('项目不存在或已被重置');
  }
  dbSet('cashFlowItems', withoutId(list, id));
  return ok(true);
}
