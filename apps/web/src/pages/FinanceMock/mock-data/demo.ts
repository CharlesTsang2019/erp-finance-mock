import { FIN_MOCK_KEYS, dbReset, dbRestore, dbSnapshot } from './db';
import { fail, ok, type BizResult } from './shared/result';

/** 校验备份原文并解析：合法 JSON／对象／含种子版本标记（纯函数；文案沿用现状） */
export function parseSnapshot(content: string): BizResult<Record<string, unknown>> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return fail('备份文件不是合法 JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return fail('备份文件格式不正确');
  }
  const snapshot = parsed as Record<string, unknown>;
  if (!(FIN_MOCK_KEYS.seedVersion in snapshot)) {
    return fail('备份文件缺少种子版本信息');
  }
  return ok(snapshot);
}

/** 重置演示数据：清全部内存集合并回种子 */
export function resetDemo(): BizResult<boolean> {
  dbReset();
  return ok(true);
}

/** 导出快照 */
export function exportDemo(): BizResult<Record<string, unknown>> {
  return ok(dbSnapshot());
}

/** 导入快照：先校验，再整包替换（只认已知集合键） */
export function importDemo(content: string): BizResult<boolean> {
  const parsed = parseSnapshot(content);
  if (!parsed.ok) {
    return parsed;
  }
  dbRestore(parsed.data);
  return ok(true);
}
