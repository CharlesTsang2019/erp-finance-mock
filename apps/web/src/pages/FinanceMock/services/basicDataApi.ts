import { SEED_SETTINGS } from '../mock-data/seeds/seedSettings';
import { FIN_MOCK_KEYS, finMockLoad, finMockSave } from './storage';
import { withDelay, withDelayError } from './mockApi';
import { subjectName } from './subjectApi';
import type {
  ApiRes,
  CashFlowItemFilter,
  CashFlowItemInput,
  MockCashFlowItem,
  MockPayAccount,
  PayAccountFilter,
  PayAccountInput,
} from './types';

/**
 * 基础财务资料 API：付款方式与银行账户（P-07）、现金流量项目（P-08）。
 */

/** 付款账户读取（缺失/损坏回种子） */
export function loadPayAccounts(): MockPayAccount[] {
  return finMockLoad<MockPayAccount[]>(FIN_MOCK_KEYS.payAccounts, () => SEED_SETTINGS.payAccounts);
}

function savePayAccounts(list: MockPayAccount[]): void {
  finMockSave(FIN_MOCK_KEYS.payAccounts, list);
}

/** 现金流量项目读取（缺失/损坏回种子） */
function loadCashFlowItems(): MockCashFlowItem[] {
  return finMockLoad<MockCashFlowItem[]>(
    FIN_MOCK_KEYS.cashFlowItems,
    () => SEED_SETTINGS.cashFlowItems,
  );
}

function saveCashFlowItems(list: MockCashFlowItem[]): void {
  finMockSave(FIN_MOCK_KEYS.cashFlowItems, list);
}

/** 付款账户列表（类型过滤＋名称模糊） */
export async function listPayAccounts(
  filter?: PayAccountFilter,
): Promise<ApiRes<MockPayAccount[]>> {
  let list = loadPayAccounts();
  if (filter?.type) {
    list = list.filter((a) => a.type === filter.type);
  }
  if (filter?.keyword) {
    const kw = filter.keyword.trim();
    if (kw) {
      list = list.filter((a) => a.name.includes(kw));
    }
  }
  return withDelay(list);
}

/** 新增或编辑付款账户（银行转账必须填账号；对应科目编码必须存在） */
export async function savePayAccount(input: PayAccountInput): Promise<ApiRes<MockPayAccount>> {
  const name = (input.name ?? '').trim();
  if (!name) {
    return withDelayError('请输入账户名称');
  }
  if (input.type === 'BANK' && !(input.accountNo ?? '').trim()) {
    return withDelayError('银行转账账户必须填写账号（可脱敏）');
  }
  if ((input.subjectCode ?? '').trim() && !subjectName(input.subjectCode)) {
    return withDelayError('对应科目不存在');
  }
  const list = loadPayAccounts();
  const accountNo = (input.accountNo ?? '').trim() || undefined;
  const subjectCode = (input.subjectCode ?? '').trim() || undefined;
  if (input.id) {
    const idx = list.findIndex((a) => a.id === input.id);
    if (idx < 0) {
      return withDelayError('账户不存在或已被重置');
    }
    const updated: MockPayAccount = {
      ...list[idx],
      type: input.type,
      name,
      accountNo,
      currency: input.currency,
      subjectCode,
    };
    const next = [...list];
    next[idx] = updated;
    savePayAccounts(next);
    return withDelay(updated);
  }
  const created: MockPayAccount = {
    id: `PAY-${String(list.length + 1).padStart(3, '0')}`,
    type: input.type,
    name,
    accountNo,
    currency: input.currency,
    subjectCode,
    enabled: true,
  };
  savePayAccounts([...list, created]);
  return withDelay(created);
}

/** 启用/停用付款账户 */
export async function togglePayAccount(
  id: string,
  enabled: boolean,
): Promise<ApiRes<MockPayAccount>> {
  const list = loadPayAccounts();
  const idx = list.findIndex((a) => a.id === id);
  if (idx < 0) {
    return withDelayError('账户不存在或已被重置');
  }
  const updated: MockPayAccount = { ...list[idx], enabled };
  const next = [...list];
  next[idx] = updated;
  savePayAccounts(next);
  return withDelay(updated);
}

/** 删除付款账户 */
export async function deletePayAccount(id: string): Promise<ApiRes<boolean>> {
  const list = loadPayAccounts();
  if (!list.some((a) => a.id === id)) {
    return withDelayError('账户不存在或已被重置');
  }
  savePayAccounts(list.filter((a) => a.id !== id));
  return withDelay(true);
}

/** 现金流量项目列表（类别过滤＋编码/名称模糊） */
export async function listCashFlowItems(
  filter?: CashFlowItemFilter,
): Promise<ApiRes<MockCashFlowItem[]>> {
  let list = loadCashFlowItems();
  if (filter?.category) {
    list = list.filter((c) => c.category === filter.category);
  }
  if (filter?.keyword) {
    const kw = filter.keyword.trim();
    if (kw) {
      list = list.filter((c) => c.code.includes(kw) || c.name.includes(kw));
    }
  }
  list = [...list].sort((a, b) => a.code.localeCompare(b.code));
  return withDelay(list);
}

/** 新增或编辑现金流量项目（编码全局唯一） */
export async function saveCashFlowItem(
  input: CashFlowItemInput,
): Promise<ApiRes<MockCashFlowItem>> {
  const code = (input.code ?? '').trim();
  const name = (input.name ?? '').trim();
  if (!code) {
    return withDelayError('请输入项目编码');
  }
  if (!name) {
    return withDelayError('请输入项目名称');
  }
  const list = loadCashFlowItems();
  if (input.id) {
    const idx = list.findIndex((c) => c.id === input.id);
    if (idx < 0) {
      return withDelayError('项目不存在或已被重置');
    }
    if (list.some((c) => c.id !== input.id && c.code === code)) {
      return withDelayError(`项目编码 ${code} 已存在`);
    }
    const updated: MockCashFlowItem = { ...list[idx], code, name, category: input.category };
    const next = [...list];
    next[idx] = updated;
    saveCashFlowItems(next);
    return withDelay(updated);
  }
  if (list.some((c) => c.code === code)) {
    return withDelayError(`项目编码 ${code} 已存在`);
  }
  const created: MockCashFlowItem = { id: code, code, name, category: input.category };
  saveCashFlowItems([...list, created]);
  return withDelay(created);
}

/** 删除现金流量项目 */
export async function deleteCashFlowItem(id: string): Promise<ApiRes<boolean>> {
  const list = loadCashFlowItems();
  if (!list.some((c) => c.id === id)) {
    return withDelayError('项目不存在或已被重置');
  }
  saveCashFlowItems(list.filter((c) => c.id !== id));
  return withDelay(true);
}
