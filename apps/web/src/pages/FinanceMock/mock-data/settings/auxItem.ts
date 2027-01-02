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
import { DIMENSION_ORDER } from './dimension';
import type { AuxItemInput, MockAuxItem } from '../types';

/** 辅助核算档案仓库（P-05）。维度口径＝五维（客户/供应商/部门/员工/项目）。 */

/** 辅助档案列表查询入参（分页＋过滤） */
export interface AuxItemQuery {
  page?: number;
  size?: number;
  dimension?: MockAuxItem['dimension'];
  /** 编码/名称模糊 */
  keyword?: string;
}

/** 辅助档案列表（维度顺序在前、编码次之） */
export function listAuxItems(query: AuxItemQuery = {}): BizResult<Page<MockAuxItem>> {
  let list = dbGet('auxItems');
  if (query.dimension) {
    list = list.filter((a) => a.dimension === query.dimension);
  }
  const kw = query.keyword?.trim();
  if (kw) {
    list = list.filter((a) => a.code.includes(kw) || a.name.includes(kw));
  }
  const sorted = [...list].sort(
    (a, b) =>
      DIMENSION_ORDER.indexOf(a.dimension) - DIMENSION_ORDER.indexOf(b.dimension) ||
      a.code.localeCompare(b.code),
  );
  return ok(paginate(sorted, query.page, query.size));
}

/** 新增辅助档案（同维度内编码唯一） */
export function createAuxItem(input: AuxItemInput): BizResult<MockAuxItem> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!code) {
    return fail('请输入档案编码');
  }
  if (!name) {
    return fail('请输入档案名称');
  }
  const list = dbGet('auxItems');
  if (list.some((a) => a.dimension === input.dimension && a.code === code)) {
    return fail(`维度内编码 ${code} 已存在`);
  }
  const created: MockAuxItem = { id: code, dimension: input.dimension, code, name, enabled: true };
  dbSet('auxItems', [...list, created]);
  return ok(created);
}

/** 编辑辅助档案（编辑时维度不可改） */
export function updateAuxItem(id: string, input: AuxItemInput): BizResult<MockAuxItem> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!code) {
    return fail('请输入档案编码');
  }
  if (!name) {
    return fail('请输入档案名称');
  }
  const list = dbGet('auxItems');
  const original = list.find((a) => a.id === id);
  if (!original) {
    return fail('档案不存在或已被重置');
  }
  if (original.dimension !== input.dimension) {
    return fail('档案维度不可修改');
  }
  if (list.some((a) => a.id !== id && a.dimension === input.dimension && a.code === code)) {
    return fail(`维度内编码 ${code} 已存在`);
  }
  const updated: MockAuxItem = { ...original, code, name };
  dbSet('auxItems', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 启用／停用辅助档案（停用后不可再被新单据引用） */
export function toggleAuxItem(id: string, enabled: boolean): BizResult<MockAuxItem> {
  const list = dbGet('auxItems');
  const original = list.find((a) => a.id === id);
  if (!original) {
    return fail('档案不存在或已被重置');
  }
  const updated: MockAuxItem = { ...original, enabled };
  dbSet('auxItems', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 删除辅助档案（被往来单位对照引用时不可删，提示停用） */
export function deleteAuxItem(id: string): BizResult<boolean> {
  const list = dbGet('auxItems');
  if (!list.some((a) => a.id === id)) {
    return fail('档案不存在或已被重置');
  }
  if (dbGet('partnerMappings').some((m) => m.dimItemId === id)) {
    return fail('该档案已被往来单位对照引用，不能删除，可停用');
  }
  dbSet('auxItems', withoutId(list, id));
  return ok(true);
}
