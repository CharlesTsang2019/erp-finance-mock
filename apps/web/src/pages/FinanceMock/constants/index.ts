import type {
  MockAuxDimension,
  MockCashFlowCategory,
  MockDirection,
  MockDocType,
  MockPayAccountType,
  MockPeriodStatus,
  MockSubjectCategory,
  MockVoucherStatus,
} from '../services/types';

/** localStorage 键命名空间前缀 */
export const FIN_MOCK_NS = 'finMock.';

/** 种子版本：种子结构演进时升级触发重灌（D3：科目增属性＋基础设置域新键，升 2） */
export const FIN_MOCK_SEED_VERSION = 2;

/** 默认会计期间 */
export const DEFAULT_PERIOD = '2026-12';

/** 凭证状态 → 中文标签 */
export const VOUCHER_STATUS_LABELS: Record<MockVoucherStatus, string> = {
  DRAFT: '草稿',
  APPROVED: '已审核',
  POSTED: '已过账',
  REVERSED: '已红冲',
};

/** 凭证状态可选值（下拉用） */
export const VOUCHER_STATUS_OPTIONS = (
  Object.keys(VOUCHER_STATUS_LABELS) as MockVoucherStatus[]
).map((value) => ({ value, label: VOUCHER_STATUS_LABELS[value] }));

/** 状态字典色（Badge/Tag 用） */
export const VOUCHER_STATUS_COLORS: Record<MockVoucherStatus, string> = {
  DRAFT: 'default',
  APPROVED: 'processing',
  POSTED: 'success',
  REVERSED: 'error',
};

/** 发号格式：记-${seq 4 位} */
export function formatVoucherNo(seq: number): string {
  return `记-${String(seq).padStart(4, '0')}`;
}

/** 金额归一到两位小数 */
export function roundAmount(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/** ========= 基础设置域 UI 常量（D3） ========= */

/** 字典 → 下拉可选值 */
function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

/** 会计期间状态 → 中文标签 */
export const PERIOD_STATUS_LABELS: Record<MockPeriodStatus, string> = {
  NOT_STARTED: '未启用',
  ENABLED: '已启用',
  CLOSED: '已结账',
};

/** 会计期间状态可选值（下拉用） */
export const PERIOD_STATUS_OPTIONS = toOptions(PERIOD_STATUS_LABELS);

/** 会计期间状态色（Tag/Badge 用） */
export const PERIOD_STATUS_COLORS: Record<MockPeriodStatus, string> = {
  NOT_STARTED: 'default',
  ENABLED: 'processing',
  CLOSED: 'success',
};

/** 科目类别 → 中文标签 */
export const SUBJECT_CATEGORY_LABELS: Record<MockSubjectCategory, string> = {
  ASSET: '资产',
  LIABILITY: '负债',
  EQUITY: '权益',
  COST: '成本',
  PROFIT_LOSS: '损益',
};

/** 科目类别可选值 */
export const SUBJECT_CATEGORY_OPTIONS = toOptions(SUBJECT_CATEGORY_LABELS);

/** 科目类别色 */
export const SUBJECT_CATEGORY_COLORS: Record<MockSubjectCategory, string> = {
  ASSET: 'blue',
  LIABILITY: 'orange',
  EQUITY: 'purple',
  COST: 'cyan',
  PROFIT_LOSS: 'green',
};

/** 借贷方向 → 中文标签 */
export const DIRECTION_LABELS: Record<MockDirection, string> = {
  DEBIT: '借',
  CREDIT: '贷',
};

/** 借贷方向可选值 */
export const DIRECTION_OPTIONS = toOptions(DIRECTION_LABELS);

/** 辅助核算维度 → 中文标签 */
export const AUX_DIMENSION_LABELS: Record<MockAuxDimension, string> = {
  CUSTOMER: '客户',
  SUPPLIER: '供应商',
  DEPARTMENT: '部门',
  EMPLOYEE: '员工',
  PROJECT: '项目',
};

/** 辅助核算维度可选值 */
export const AUX_DIMENSION_OPTIONS = toOptions(AUX_DIMENSION_LABELS);

/** 辅助核算维度色 */
export const AUX_DIMENSION_COLORS: Record<MockAuxDimension, string> = {
  CUSTOMER: 'blue',
  SUPPLIER: 'orange',
  DEPARTMENT: 'cyan',
  EMPLOYEE: 'purple',
  PROJECT: 'green',
};

/** 付款方式与账户类型 → 中文标签 */
export const PAY_ACCOUNT_TYPE_LABELS: Record<MockPayAccountType, string> = {
  CASH: '现金',
  BANK: '银行转账',
  ACCEPTANCE: '承兑',
};

/** 付款方式与账户类型可选值 */
export const PAY_ACCOUNT_TYPE_OPTIONS = toOptions(PAY_ACCOUNT_TYPE_LABELS);

/** 现金流量项目类别 → 中文标签 */
export const CASH_FLOW_CATEGORY_LABELS: Record<MockCashFlowCategory, string> = {
  OPERATION: '经营活动',
  INVESTING: '投资活动',
  FINANCING: '筹资活动',
};

/** 现金流量项目类别可选值 */
export const CASH_FLOW_CATEGORY_OPTIONS = toOptions(CASH_FLOW_CATEGORY_LABELS);

/** 现金流量项目类别色 */
export const CASH_FLOW_CATEGORY_COLORS: Record<MockCashFlowCategory, string> = {
  OPERATION: 'blue',
  INVESTING: 'gold',
  FINANCING: 'purple',
};

/** 适用单据类型 → 中文标签（凭证模板；与后续应收应付域一致） */
export const DOC_TYPE_LABELS: Record<MockDocType, string> = {
  AR: '应收单',
  AP: '应付单',
  RECEIPT: '收款单',
  PAYMENT: '付款单',
};

/** 适用单据类型可选值 */
export const DOC_TYPE_OPTIONS = toOptions(DOC_TYPE_LABELS);

/** 适用单据类型色 */
export const DOC_TYPE_COLORS: Record<MockDocType, string> = {
  AR: 'blue',
  AP: 'orange',
  RECEIPT: 'green',
  PAYMENT: 'purple',
};
