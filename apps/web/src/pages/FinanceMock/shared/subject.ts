/** 科目最小结构：页面传生成类型 FinanceAPI.Subject、mock 传手写域类型都能适配 */
export interface SubjectLike {
  code: string;
  name: string;
  parentCode?: string;
  sealed: boolean;
}

/** 末级科目：无下级（派生计算，不落存储） */
export function isLeafSubject(list: readonly SubjectLike[], code: string): boolean {
  return !list.some((s) => s.parentCode === code);
}

/** 科目编码 → 名称（分录冗余名回填共用；封存科目仍在册，回填不受影响） */
export function subjectName(list: readonly SubjectLike[], code?: string): string | undefined {
  if (!code) return undefined;
  return list.find((s) => s.code === code)?.name;
}

/** 科目展示文案：编码＋名称 */
export function subjectLabel(list: readonly SubjectLike[], code?: string): string {
  if (!code) return '';
  const name = subjectName(list, code);
  return name ? `${code} ${name}` : code;
}

/** 可用于记账的科目：未封存且末级（选择器与录入校验共用同一口径） */
export function entrySubjectOptions<T extends SubjectLike>(list: readonly T[]): T[] {
  return list.filter((s) => !s.sealed && isLeafSubject(list, s.code));
}

/** 记账科目校验：返回 null＝可用；否则返回不可用原因文案 */
export function entrySubjectIssue(list: readonly SubjectLike[], code: string): string | null {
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
export function parseSubjectLevel(code: string): { level: number; parentCode?: string } | null {
  if (!/^\d+$/.test(code)) return null;
  if (code.length < 4 || code.length % 2 !== 0) return null;
  const level = (code.length - 4) / 2 + 1;
  if (level > 4) return null;
  if (level === 1) return { level: 1 };
  return { level, parentCode: code.slice(0, -2) };
}
