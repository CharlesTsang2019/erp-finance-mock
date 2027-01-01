import { SEED_SETTINGS } from '../mock-data/seeds/seedSettings';
import { FIN_MOCK_KEYS, finMockLoad, finMockSave } from './storage';
import { withDelay, withDelayError } from './mockApi';
import type {
  ApiRes,
  AuxItemFilter,
  AuxItemInput,
  MockAuxDimension,
  MockAuxItem,
  MockPartnerMapping,
  PartnerMappingFilter,
  PartnerMappingInput,
} from './types';

/**
 * 辅助核算档案（P-05）与往来单位对照（P-06）API。
 * 维度口径＝需求 v1 §5.2 五维（客户/供应商/部门/员工/项目）；
 * 对照仅限客户/供应商两维（往来科目必须挂客户或供应商）。
 */

/** 辅助档案读取（缺失/损坏回种子） */
export function loadAuxItems(): MockAuxItem[] {
  return finMockLoad<MockAuxItem[]>(FIN_MOCK_KEYS.auxItems, () => SEED_SETTINGS.auxItems);
}

function saveAuxItems(list: MockAuxItem[]): void {
  finMockSave(FIN_MOCK_KEYS.auxItems, list);
}

/** 往来对照读取（缺失/损坏回种子） */
function loadPartnerMappings(): MockPartnerMapping[] {
  return finMockLoad<MockPartnerMapping[]>(
    FIN_MOCK_KEYS.partnerMappings,
    () => SEED_SETTINGS.partnerMappings,
  );
}

function savePartnerMappings(list: MockPartnerMapping[]): void {
  finMockSave(FIN_MOCK_KEYS.partnerMappings, list);
}

const DIMENSION_ORDER: MockAuxDimension[] = [
  'CUSTOMER',
  'SUPPLIER',
  'DEPARTMENT',
  'EMPLOYEE',
  'PROJECT',
];

/** 辅助档案列表（维度顺序在前、编码次之） */
export async function listAuxItems(filter?: AuxItemFilter): Promise<ApiRes<MockAuxItem[]>> {
  let list = loadAuxItems();
  if (filter?.dimension) {
    list = list.filter((a) => a.dimension === filter.dimension);
  }
  if (filter?.keyword) {
    const kw = filter.keyword.trim();
    if (kw) {
      list = list.filter((a) => a.code.includes(kw) || a.name.includes(kw));
    }
  }
  list = [...list].sort(
    (a, b) =>
      DIMENSION_ORDER.indexOf(a.dimension) - DIMENSION_ORDER.indexOf(b.dimension) ||
      a.code.localeCompare(b.code),
  );
  return withDelay(list);
}

/** 新增或编辑辅助档案（同维度内编码唯一；编辑时维度不可改） */
export async function saveAuxItem(input: AuxItemInput): Promise<ApiRes<MockAuxItem>> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!code) {
    return withDelayError('请输入档案编码');
  }
  if (!name) {
    return withDelayError('请输入档案名称');
  }
  const list = loadAuxItems();
  if (input.id) {
    const idx = list.findIndex((a) => a.id === input.id);
    if (idx < 0) {
      return withDelayError('档案不存在或已被重置');
    }
    const original = list[idx];
    if (original.dimension !== input.dimension) {
      return withDelayError('档案维度不可修改');
    }
    if (list.some((a) => a.id !== input.id && a.dimension === input.dimension && a.code === code)) {
      return withDelayError(`维度内编码 ${code} 已存在`);
    }
    const updated: MockAuxItem = { ...original, code, name };
    const next = [...list];
    next[idx] = updated;
    saveAuxItems(next);
    return withDelay(updated);
  }
  if (list.some((a) => a.dimension === input.dimension && a.code === code)) {
    return withDelayError(`维度内编码 ${code} 已存在`);
  }
  const created: MockAuxItem = { id: code, dimension: input.dimension, code, name, enabled: true };
  saveAuxItems([...list, created]);
  return withDelay(created);
}

/** 启用/停用辅助档案（停用后不可再被新单据引用） */
export async function toggleAuxItem(id: string, enabled: boolean): Promise<ApiRes<MockAuxItem>> {
  const list = loadAuxItems();
  const idx = list.findIndex((a) => a.id === id);
  if (idx < 0) {
    return withDelayError('档案不存在或已被重置');
  }
  const updated: MockAuxItem = { ...list[idx], enabled };
  const next = [...list];
  next[idx] = updated;
  saveAuxItems(next);
  return withDelay(updated);
}

/** 删除辅助档案（被往来单位对照引用时不可删，提示停用） */
export async function deleteAuxItem(id: string): Promise<ApiRes<boolean>> {
  const list = loadAuxItems();
  if (!list.some((a) => a.id === id)) {
    return withDelayError('档案不存在或已被重置');
  }
  const referenced = loadPartnerMappings().some((m) => m.dimItemId === id);
  if (referenced) {
    return withDelayError('该档案已被往来单位对照引用，不能删除，可停用');
  }
  saveAuxItems(list.filter((a) => a.id !== id));
  return withDelay(true);
}

/** 往来单位对照列表 */
export async function listPartnerMappings(
  filter?: PartnerMappingFilter,
): Promise<ApiRes<MockPartnerMapping[]>> {
  let list = loadPartnerMappings();
  if (filter?.keyword) {
    const kw = filter.keyword.trim();
    if (kw) {
      list = list.filter((m) => m.partnerCode.includes(kw) || m.partnerName.includes(kw));
    }
  }
  list = [...list].sort((a, b) => a.partnerCode.localeCompare(b.partnerCode));
  return withDelay(list);
}

/**
 * 新增或编辑往来对照（档案项必须存在且维度一致；往来单位编码唯一）。
 * 停用档案口径（PR #17 复核修复）：停用只挡「新引用」——新增一律禁止引用停用档案；
 * 编辑沿用原档案（dimItemId 未变）允许只改其他字段，更换档案时新档案必须启用。
 */
export async function savePartnerMapping(
  input: PartnerMappingInput,
): Promise<ApiRes<MockPartnerMapping>> {
  const partnerCode = (input.partnerCode ?? '').trim();
  const partnerName = (input.partnerName ?? '').trim();
  if (!partnerCode) {
    return withDelayError('请输入往来单位编码');
  }
  if (!partnerName) {
    return withDelayError('请输入往来单位名称');
  }
  const item = loadAuxItems().find((a) => a.id === input.dimItemId);
  if (!item) {
    return withDelayError('对照的辅助档案项不存在');
  }
  if (item.dimension !== input.dimension) {
    return withDelayError('辅助档案项维度与对照维度不一致');
  }
  const list = loadPartnerMappings();
  if (input.id) {
    const idx = list.findIndex((m) => m.id === input.id);
    if (idx < 0) {
      return withDelayError('对照记录不存在或已被重置');
    }
    if (list.some((m) => m.id !== input.id && m.partnerCode === partnerCode)) {
      return withDelayError(`往来单位编码 ${partnerCode} 已存在对照`);
    }
    // 停用档案只挡新引用：沿用原档案允许改其他字段；更换档案时新档案必须启用
    if (list[idx].dimItemId !== input.dimItemId && !item.enabled) {
      return withDelayError('对照的辅助档案项已停用，请先启用');
    }
    const updated: MockPartnerMapping = {
      ...list[idx],
      partnerCode,
      partnerName,
      dimension: input.dimension,
      dimItemId: input.dimItemId,
    };
    const next = [...list];
    next[idx] = updated;
    savePartnerMappings(next);
    return withDelay(updated);
  }
  // 新增对照：一律不允许引用停用档案（停用只挡新引用）
  if (!item.enabled) {
    return withDelayError('对照的辅助档案项已停用，请先启用');
  }
  if (list.some((m) => m.partnerCode === partnerCode)) {
    return withDelayError(`往来单位编码 ${partnerCode} 已存在对照`);
  }
  const created: MockPartnerMapping = {
    id: `M${Date.now()}`,
    partnerCode,
    partnerName,
    dimension: input.dimension,
    dimItemId: input.dimItemId,
    enabled: true,
  };
  savePartnerMappings([...list, created]);
  return withDelay(created);
}

/** 启用/停用对照 */
export async function togglePartnerMapping(
  id: string,
  enabled: boolean,
): Promise<ApiRes<MockPartnerMapping>> {
  const list = loadPartnerMappings();
  const idx = list.findIndex((m) => m.id === id);
  if (idx < 0) {
    return withDelayError('对照记录不存在或已被重置');
  }
  const updated: MockPartnerMapping = { ...list[idx], enabled };
  const next = [...list];
  next[idx] = updated;
  savePartnerMappings(next);
  return withDelay(updated);
}

/** 删除对照 */
export async function deletePartnerMapping(id: string): Promise<ApiRes<boolean>> {
  const list = loadPartnerMappings();
  if (!list.some((m) => m.id === id)) {
    return withDelayError('对照记录不存在或已被重置');
  }
  savePartnerMappings(list.filter((m) => m.id !== id));
  return withDelay(true);
}
