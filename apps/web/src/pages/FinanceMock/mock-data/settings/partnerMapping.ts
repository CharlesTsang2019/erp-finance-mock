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
import type { MockAuxItem, MockPartnerMapping, PartnerMappingInput } from '../types';

/** 往来单位对照仓库（P-06）。对照仅限客户/供应商两维（往来科目必须挂客户或供应商）。 */

/** 往来对照列表查询入参（分页＋过滤） */
export interface PartnerMappingQuery {
  page?: number;
  size?: number;
  /** 往来单位编码/名称模糊 */
  keyword?: string;
}

/** 往来单位对照列表（往来单位编码升序） */
export function listPartnerMappings(
  query: PartnerMappingQuery = {},
): BizResult<Page<MockPartnerMapping>> {
  let list = dbGet('partnerMappings');
  const kw = query.keyword?.trim();
  if (kw) {
    list = list.filter((m) => m.partnerCode.includes(kw) || m.partnerName.includes(kw));
  }
  const sorted = [...list].sort((a, b) => a.partnerCode.localeCompare(b.partnerCode));
  return ok(paginate(sorted, query.page, query.size));
}

/** 对照入参公共校验：编码/名称必填，档案项存在且维度一致（新增与编辑共用同一口径） */
function resolveMappingInput(
  input: PartnerMappingInput,
): BizResult<{ partnerCode: string; partnerName: string; item: MockAuxItem }> {
  const partnerCode = (input.partnerCode ?? '').trim();
  const partnerName = (input.partnerName ?? '').trim();
  if (!partnerCode) {
    return fail('请输入往来单位编码');
  }
  if (!partnerName) {
    return fail('请输入往来单位名称');
  }
  const item = dbGet('auxItems').find((a) => a.id === input.dimItemId);
  if (!item) {
    return fail('对照的辅助档案项不存在');
  }
  if (item.dimension !== input.dimension) {
    return fail('辅助档案项维度与对照维度不一致');
  }
  return ok({ partnerCode, partnerName, item });
}

/** 新增对照：一律不允许引用停用档案（停用只挡新引用）；往来单位编码唯一 */
export function createPartnerMapping(input: PartnerMappingInput): BizResult<MockPartnerMapping> {
  const resolved = resolveMappingInput(input);
  if (!resolved.ok) {
    return resolved;
  }
  const { partnerCode, partnerName, item } = resolved.data;
  if (!item.enabled) {
    return fail('对照的辅助档案项已停用，请先启用');
  }
  const list = dbGet('partnerMappings');
  if (list.some((m) => m.partnerCode === partnerCode)) {
    return fail(`往来单位编码 ${partnerCode} 已存在对照`);
  }
  const created: MockPartnerMapping = {
    id: `M${Date.now()}`,
    partnerCode,
    partnerName,
    dimension: input.dimension,
    dimItemId: input.dimItemId,
    enabled: true,
  };
  dbSet('partnerMappings', [...list, created]);
  return ok(created);
}

/** 编辑对照：停用档案只挡新引用——沿用原档案允许只改其他字段，更换档案时新档案必须启用 */
export function updatePartnerMapping(
  id: string,
  input: PartnerMappingInput,
): BizResult<MockPartnerMapping> {
  const resolved = resolveMappingInput(input);
  if (!resolved.ok) {
    return resolved;
  }
  const { partnerCode, partnerName, item } = resolved.data;
  const list = dbGet('partnerMappings');
  const original = list.find((m) => m.id === id);
  if (!original) {
    return fail('对照记录不存在或已被重置');
  }
  if (list.some((m) => m.id !== id && m.partnerCode === partnerCode)) {
    return fail(`往来单位编码 ${partnerCode} 已存在对照`);
  }
  if (original.dimItemId !== input.dimItemId && !item.enabled) {
    return fail('对照的辅助档案项已停用，请先启用');
  }
  const updated: MockPartnerMapping = {
    ...original,
    partnerCode,
    partnerName,
    dimension: input.dimension,
    dimItemId: input.dimItemId,
  };
  dbSet('partnerMappings', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 启用/停用对照 */
export function togglePartnerMapping(id: string, enabled: boolean): BizResult<MockPartnerMapping> {
  const list = dbGet('partnerMappings');
  const original = list.find((m) => m.id === id);
  if (!original) {
    return fail('对照记录不存在或已被重置');
  }
  const updated: MockPartnerMapping = { ...original, enabled };
  dbSet('partnerMappings', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 删除对照 */
export function deletePartnerMapping(id: string): BizResult<boolean> {
  const list = dbGet('partnerMappings');
  if (!list.some((m) => m.id === id)) {
    return fail('对照记录不存在或已被重置');
  }
  dbSet('partnerMappings', withoutId(list, id));
  return ok(true);
}
