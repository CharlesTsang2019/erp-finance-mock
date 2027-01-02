import { dbGet, dbSet } from '../db';
import { subjectName } from '../../shared/subject';
import {
  fail,
  ok,
  paginate,
  replaceById,
  withoutId,
  type BizResult,
  type Page,
} from '../shared/result';
import type { MockPayAccount, MockPayAccountType, PayAccountInput } from '../types';

/** 付款方式与银行账户仓库（P-07）。 */

/** 付款账户列表查询入参（分页＋过滤） */
export interface PayAccountQuery {
  page?: number;
  size?: number;
  type?: MockPayAccountType;
  /** 名称模糊 */
  keyword?: string;
}

/** 付款账户列表（类型过滤＋名称模糊） */
export function listPaymentAccounts(query: PayAccountQuery = {}): BizResult<Page<MockPayAccount>> {
  let list = dbGet('payAccounts');
  if (query.type) {
    list = list.filter((a) => a.type === query.type);
  }
  const kw = query.keyword?.trim();
  if (kw) {
    list = list.filter((a) => a.name.includes(kw));
  }
  return ok(paginate(list, query.page, query.size));
}

/** 账户保存公共校验：名称必填、银行转账必填账号、对应科目必须存在（新增与编辑共用） */
function resolveAccountInput(
  input: PayAccountInput,
): BizResult<{ name: string; accountNo?: string; subjectCode?: string }> {
  const name = (input.name ?? '').trim();
  if (!name) {
    return fail('请输入账户名称');
  }
  if (input.type === 'BANK' && !(input.accountNo ?? '').trim()) {
    return fail('银行转账账户必须填写账号（可脱敏）');
  }
  const sc = input.subjectCode ?? '';
  if (sc.trim() && !subjectName(dbGet('subjects'), sc)) {
    return fail('对应科目不存在');
  }
  return ok({
    name,
    accountNo: (input.accountNo ?? '').trim() || undefined,
    subjectCode: sc.trim() || undefined,
  });
}

/** 新增付款账户 */
export function createPaymentAccount(input: PayAccountInput): BizResult<MockPayAccount> {
  const resolved = resolveAccountInput(input);
  if (!resolved.ok) {
    return resolved;
  }
  const { name, accountNo, subjectCode } = resolved.data;
  const list = dbGet('payAccounts');
  const created: MockPayAccount = {
    id: `PAY-${String(list.length + 1).padStart(3, '0')}`,
    type: input.type,
    name,
    accountNo,
    currency: input.currency,
    subjectCode,
    enabled: true,
  };
  dbSet('payAccounts', [...list, created]);
  return ok(created);
}

/** 编辑付款账户 */
export function updatePaymentAccount(
  id: string,
  input: PayAccountInput,
): BizResult<MockPayAccount> {
  const resolved = resolveAccountInput(input);
  if (!resolved.ok) {
    return resolved;
  }
  const { name, accountNo, subjectCode } = resolved.data;
  const list = dbGet('payAccounts');
  const original = list.find((a) => a.id === id);
  if (!original) {
    return fail('账户不存在或已被重置');
  }
  const updated: MockPayAccount = {
    ...original,
    type: input.type,
    name,
    accountNo,
    currency: input.currency,
    subjectCode,
  };
  dbSet('payAccounts', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 启用/停用付款账户 */
export function togglePaymentAccount(id: string, enabled: boolean): BizResult<MockPayAccount> {
  const list = dbGet('payAccounts');
  const original = list.find((a) => a.id === id);
  if (!original) {
    return fail('账户不存在或已被重置');
  }
  const updated: MockPayAccount = { ...original, enabled };
  dbSet('payAccounts', replaceById(list, id, updated) ?? list);
  return ok(updated);
}

/** 删除付款账户 */
export function deletePaymentAccount(id: string): BizResult<boolean> {
  const list = dbGet('payAccounts');
  if (!list.some((a) => a.id === id)) {
    return fail('账户不存在或已被重置');
  }
  dbSet('payAccounts', withoutId(list, id));
  return ok(true);
}
