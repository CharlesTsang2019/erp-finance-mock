import { SEED_SUBJECTS } from '../mock-data/seeds/seedSubjects';
import { SEED_VOUCHERS } from '../mock-data/seeds/seedVouchers';
import { FIN_MOCK_KEYS, finMockLoad, finMockSave } from './storage';
import { withDelay, withDelayError } from './mockApi';
import type { ApiRes, MockSubject, MockVoucher, SubjectFilter, SubjectInput } from './types';

/**
 * 会计科目 API（P-04）。
 * 科目主档自 D3 起入存储（键 finMock.subjects，惰性回灌 SEED_SUBJECTS）；
 * 凭证侧的科目字典/名称回填统一走本文件的同步读取函数。
 * 删除校验需要读凭证（已使用科目不能删除），直接经存储基座只读凭证键，
 * 不 import voucherApi（避免服务层互相依赖成环）。
 */

/** 科目存储读取（缺失/损坏回种子；凭证测试对种子数组的裁剪随惰性装载生效） */
export function loadSubjects(): MockSubject[] {
  return finMockLoad<MockSubject[]>(FIN_MOCK_KEYS.subjects, () => SEED_SUBJECTS);
}

function saveSubjects(list: MockSubject[]): void {
  finMockSave(FIN_MOCK_KEYS.subjects, list);
}

/** 凭证只读（删除校验用；键缺失时回灌种子，语义＝种子凭证占用的科目不可删） */
function readVouchersForUsageCheck(): MockVoucher[] {
  return finMockLoad<MockVoucher[]>(FIN_MOCK_KEYS.vouchers, () => SEED_VOUCHERS);
}

/** 科目编码 → 名称（分录冗余名回填共用；封存科目仍在册，回填不受影响） */
export function subjectName(code?: string): string | undefined {
  if (!code) return undefined;
  return loadSubjects().find((s) => s.code === code)?.name;
}

/** 科目展示文案：编码＋名称（原 MockSubjectSelect 导出迁入，单一事实源） */
export function subjectLabel(code?: string): string {
  if (!code) return '';
  const name = subjectName(code);
  return name ? `${code} ${name}` : code;
}

/** 末级科目：无下级（派生计算，不落存储） */
export function isLeafSubject(list: MockSubject[], code: string): boolean {
  return !list.some((s) => s.parentCode === code);
}

/**
 * 可用于记账的科目集合：未封存且末级（PR #17 F-02）。
 * 科目选择器（MockSubjectSelect、凭证/模板分录列）与录入校验共用同一口径。
 */
export function entrySubjectOptions(): MockSubject[] {
  const list = loadSubjects();
  return list.filter((s) => !s.sealed && isLeafSubject(list, s.code));
}

/** 记账科目校验（PR #17 F-02）：返回 null＝可用；否则返回不可用原因文案 */
export function entrySubjectIssue(code: string): string | null {
  const list = loadSubjects();
  const hit = list.find((s) => s.code === code);
  if (!hit) {
    return `科目 ${code} 不存在`;
  }
  if (hit.sealed) {
    return `科目 ${code} 已封存，不能记账`;
  }
  if (!isLeafSubject(list, code)) {
    return `科目 ${code} 非末级科目，不能记账`;
  }
  return null;
}

/** 演示级次规则（账套参数 4-2-2-2）：4 位一级，每 +2 位升一级，最长四级，纯数字编码 */
function parseLevel(code: string): { level: number; parentCode?: string } | null {
  if (!/^\d+$/.test(code)) return null;
  if (code.length < 4 || code.length % 2 !== 0) return null;
  const level = (code.length - 4) / 2 + 1;
  if (level > 4) return null;
  if (level === 1) return { level: 1 };
  return { level, parentCode: code.slice(0, -2) };
}

/** 科目列表（编码升序；keyword 编码/名称模糊、category、sealed 过滤） */
export async function listSubjects(filter?: SubjectFilter): Promise<ApiRes<MockSubject[]>> {
  let list = loadSubjects();
  if (filter?.category) {
    list = list.filter((s) => s.category === filter.category);
  }
  if (filter?.sealed !== undefined) {
    list = list.filter((s) => s.sealed === filter.sealed);
  }
  if (filter?.keyword) {
    const kw = filter.keyword.trim();
    if (kw) {
      list = list.filter((s) => s.code.includes(kw) || s.name.includes(kw));
    }
  }
  list = [...list].sort((a, b) => a.code.localeCompare(b.code));
  return withDelay(list);
}

/** 新增或编辑科目（编辑时编码不可改；级次按 4-2-2-2 推导；封存科目下不可新增） */
export async function saveSubject(input: SubjectInput): Promise<ApiRes<MockSubject>> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!name) {
    return withDelayError('请输入科目名称');
  }
  const list = loadSubjects();

  if (input.id) {
    const idx = list.findIndex((s) => s.id === input.id);
    if (idx < 0) {
      return withDelayError('科目不存在或已被重置');
    }
    const original = list[idx];
    if (original.code !== code) {
      return withDelayError('科目编码不可修改');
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
    const next = [...list];
    next[idx] = updated;
    saveSubjects(next);
    return withDelay(updated);
  }

  const parsed = parseLevel(code);
  if (!parsed) {
    return withDelayError('科目编码必须是纯数字，且符合级次规则（4 位起，每级 +2 位，最长四级）');
  }
  if (list.some((s) => s.code === code)) {
    return withDelayError(`科目编码 ${code} 已存在`);
  }
  if (parsed.parentCode) {
    const parent = list.find((s) => s.code === parsed.parentCode);
    if (!parent) {
      return withDelayError(`上级科目 ${parsed.parentCode} 不存在`);
    }
    if (parent.sealed) {
      return withDelayError(`上级科目 ${parsed.parentCode} 已封存，不能在其下新增科目`);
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
  saveSubjects([...list, created]);
  return withDelay(created);
}

/**
 * 删除科目（演示规则）：仅末级且未被任何凭证分录引用的科目可删除；
 * 其余场景提示封存（需求 v1 §5.2：已使用科目不能删除，只能封存）。
 */
export async function deleteSubject(code: string): Promise<ApiRes<boolean>> {
  const list = loadSubjects();
  if (!list.some((s) => s.code === code)) {
    return withDelayError('科目不存在或已被重置');
  }
  if (!isLeafSubject(list, code)) {
    return withDelayError('存在下级科目，不能删除');
  }
  const used = readVouchersForUsageCheck().some((v) =>
    v.entries.some((e) => e.subjectCode === code),
  );
  if (used) {
    return withDelayError('科目已被凭证使用，不能删除，只能封存');
  }
  saveSubjects(list.filter((s) => s.code !== code));
  return withDelay(true);
}

/** 封存/解封科目（封存后不可记账，凭证科目选择不再出现） */
export async function sealSubject(code: string, sealed: boolean): Promise<ApiRes<MockSubject>> {
  const list = loadSubjects();
  const idx = list.findIndex((s) => s.code === code);
  if (idx < 0) {
    return withDelayError('科目不存在或已被重置');
  }
  const updated: MockSubject = { ...list[idx], sealed };
  const next = [...list];
  next[idx] = updated;
  saveSubjects(next);
  return withDelay(updated);
}
