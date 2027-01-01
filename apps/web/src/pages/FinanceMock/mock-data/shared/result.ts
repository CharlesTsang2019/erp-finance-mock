/** 业务结果：成功带数据；失败带中文提示（层③ 转成信封 code 500） */
export type BizResult<T> = { ok: true; data: T } | { ok: false; message: string };

export function ok<T>(data: T): BizResult<T> {
  return { ok: true, data };
}

export function fail(message: string): BizResult<never> {
  return { ok: false, message };
}

/** 分页数据（与契约 PageResult 同形） */
export interface Page<T> {
  list: T[];
  total: number;
  pages: number;
  page: number;
  size: number;
}

/** 每页条数上限（与契约 size.maximum 一致） */
export const MAX_PAGE_SIZE = 200;

/** 切页：page 从 1 起，越界返回空页 */
export function paginate<T>(all: readonly T[], page = 1, size = 20): Page<T> {
  const safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
  const safePage = Math.max(1, page);
  const total = all.length;
  return {
    list: all.slice((safePage - 1) * safeSize, safePage * safeSize),
    total,
    pages: Math.ceil(total / safeSize),
    page: safePage,
    size: safeSize,
  };
}

/** 按 id 整体替换：返回新数组；id 不存在返回 undefined */
export function replaceById<T extends { id: string }>(
  list: readonly T[],
  id: string,
  next: T,
): T[] | undefined {
  const idx = list.findIndex((item) => item.id === id);
  if (idx < 0) {
    return undefined;
  }
  const copy = [...list];
  copy[idx] = next;
  return copy;
}

/** 去掉指定 id：返回新数组 */
export function withoutId<T extends { id: string }>(list: readonly T[], id: string): T[] {
  return list.filter((item) => item.id !== id);
}
