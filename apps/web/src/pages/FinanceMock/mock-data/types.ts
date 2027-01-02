/** 凭证状态（状态机 DRAFT → APPROVED → POSTED → REVERSED） */
export type MockVoucherStatus = 'DRAFT' | 'APPROVED' | 'POSTED' | 'REVERSED';

/** 会计科目（种子驱动；id 即科目编码） */
export interface MockSubject {
  id: string;
  /** 科目编码，如 1001 */
  code: string;
  /** 科目名称，如 库存现金 */
  name: string;
  /** 级次：1 一级 / 2 二级（4-2-2-2 级次下每 +2 位升一级） */
  level: number;
  /** 上级科目编码（二级及以上科目才有） */
  parentCode?: string;
  /** 科目类别（按编码首位归类） */
  category: MockSubjectCategory;
  /** 余额方向 */
  direction: MockDirection;
  /** 是否现金类（分录须配现金流量项目） */
  isCash: boolean;
  /** 是否损益类 */
  isProfitLoss: boolean;
  /** 挂接的辅助核算维度 */
  auxDimensions: MockAuxDimension[];
  /** 封存（封存后不可记账、凭证科目选择不再出现） */
  sealed: boolean;
}

/** 凭证分录行 */
export interface MockVoucherEntry {
  id: string;
  /** 科目编码 */
  subjectCode: string;
  /** 科目名称（冗余存展示） */
  subjectName: string;
  /** 分录摘要 */
  summary?: string;
  /** 借方金额（两位小数；借贷互斥） */
  debit: number;
  /** 贷方金额（两位小数；借贷互斥） */
  credit: number;
}

/** 凭证主档 */
export interface MockVoucher {
  id: string;
  /** 凭证号，如 记-0001；红字冲销为 原单号-R */
  voucherNo: string;
  /** 会计期间，如 2026-12 */
  period: string;
  /** 凭证日期，如 2026-12-05 */
  voucherDate: string;
  status: MockVoucherStatus;
  /** 凭证摘要（列表模糊查询用） */
  summary: string;
  entries: MockVoucherEntry[];
  createdAt: string;
  updatedAt: string;
}

/** 新建/编辑凭证入参（id 有值为编辑，仅 DRAFT 可改） */
export interface VoucherInput {
  id?: string;
  period: string;
  voucherDate: string;
  summary: string;
  entries: MockVoucherEntry[];
}

/** 凭证列表过滤条件 */
export interface VoucherFilter {
  /** 会计期间，如 2026-12 */
  period?: string;
  status?: MockVoucherStatus;
  /** 摘要模糊 */
  keyword?: string;
}

/** 凭证列表查询入参（分页＋过滤；形状＝契约 listVouchers 查询参数） */
export interface VoucherQuery extends VoucherFilter {
  page?: number;
  size?: number;
  /** 来源单据类型（单据反查；随单据生成凭证批次启用，本期不参与过滤） */
  sourceType?: string;
  /** 来源单据 ID（同上） */
  sourceId?: string;
}

/** ========= 基础设置域（D3 新增；四层迁移时并入 mock-data/types.ts） ========= */

/** 会计期间状态 */
export type MockPeriodStatus = 'NOT_STARTED' | 'ENABLED' | 'CLOSED';

/** 会计期间（id＝YYYY-MM，与 yearMonth 同值） */
export interface MockPeriod {
  id: string;
  yearMonth: string;
  status: MockPeriodStatus;
}

/** 科目类别 */
export type MockSubjectCategory = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'COST' | 'PROFIT_LOSS';

/** 借贷方向 */
export type MockDirection = 'DEBIT' | 'CREDIT';

/** 辅助核算维度（需求 v1 §5.2：客户、供应商、部门、员工、项目） */
export type MockAuxDimension = 'CUSTOMER' | 'SUPPLIER' | 'DEPARTMENT' | 'EMPLOYEE' | 'PROJECT';

/** 账套参数（一期只建演示公司一个账套；id 固定 demo） */
export interface MockBook {
  id: string;
  code: string;
  name: string;
  /** 会计准则 */
  standard: string;
  /** 启用期间 YYYY-MM */
  enabledPeriod: string;
  /** 科目编码级次，如 4-2-2-2 */
  subjectLevelPattern: string;
  /** 凭证编号方式（演示固定：按期间连续） */
  voucherNoMode: string;
  /** 审核后自动过账 */
  autoPostAfterAudit: boolean;
  /** 制单人与审核人必须不同（演示固定强制，不开放编辑） */
  makerAuditorSeparate: boolean;
  /** 现金类科目分录须分配现金流量项目（演示固定强制，不开放编辑） */
  cashFlowRequired: boolean;
  /** 账簿含未过账凭证 */
  ledgerIncludeUnposted: boolean;
  /** 结账前必须全部过账 */
  postAllBeforeClose: boolean;
  /** 报表负数重分类 */
  negativeReclass: boolean;
  updatedAt: string;
}

/** 账套参数编辑入参（可改字段全部可选） */
export type BookInput = Partial<
  Pick<
    MockBook,
    | 'name'
    | 'standard'
    | 'enabledPeriod'
    | 'subjectLevelPattern'
    | 'voucherNoMode'
    | 'autoPostAfterAudit'
    | 'ledgerIncludeUnposted'
    | 'postAllBeforeClose'
    | 'negativeReclass'
  >
>;

/** 辅助核算档案项 */
export interface MockAuxItem {
  id: string;
  dimension: MockAuxDimension;
  code: string;
  name: string;
  /** 启用（停用后不可再被新单据引用；已引用关系不受影响） */
  enabled: boolean;
}

/** 往来单位对照（旧系统往来单位 → 辅助档案项；P-06） */
export interface MockPartnerMapping {
  id: string;
  /** 旧系统往来单位编码 */
  partnerCode: string;
  partnerName: string;
  /** 对照维度（限客户／供应商） */
  dimension: 'CUSTOMER' | 'SUPPLIER';
  /** 辅助档案项 id */
  dimItemId: string;
  enabled: boolean;
}

/** 付款方式与账户类型（需求 v1 §4.2 预置：现金、银行转账、承兑） */
export type MockPayAccountType = 'CASH' | 'BANK' | 'ACCEPTANCE';

/** 付款方式与银行账户 */
export interface MockPayAccount {
  id: string;
  type: MockPayAccountType;
  name: string;
  /** 账号（演示脱敏） */
  accountNo?: string;
  currency: string;
  /** 对应科目编码（现金／银行账户对应科目） */
  subjectCode?: string;
  enabled: boolean;
}

/** 现金流量项目类别 */
export type MockCashFlowCategory = 'OPERATION' | 'INVESTING' | 'FINANCING';

/** 现金流量项目 */
export interface MockCashFlowItem {
  id: string;
  code: string;
  name: string;
  category: MockCashFlowCategory;
}

/** 适用单据类型（凭证模板；与后续应收应付域约定一致，D2 §6.4-5） */
export type MockDocType = 'AR' | 'AP' | 'RECEIPT' | 'PAYMENT';

/** 凭证模板分录行 */
export interface MockTemplateEntry {
  id: string;
  /** 借贷方向 */
  direction: MockDirection;
  subjectCode: string;
  /** 科目名称（冗余存展示） */
  subjectName: string;
  /** 金额公式文本（如 {含税金额}；公式取数在后续批次生成凭证时实现） */
  amountExpr: string;
  /** 辅助核算来源维度 */
  auxDimension?: MockAuxDimension;
  /** 摘要公式文本 */
  summaryExpr?: string;
  /** 样例金额（模板试算用，演示假设） */
  demoAmount: number;
}

/** 凭证模板 */
export interface MockVoucherTemplate {
  id: string;
  code: string;
  name: string;
  applicableTypes: MockDocType[];
  entries: MockTemplateEntry[];
  createdAt: string;
  updatedAt: string;
}

/** 凭证模板新增/编辑入参 */
export interface VoucherTemplateInput {
  id?: string;
  code: string;
  name: string;
  applicableTypes: MockDocType[];
  entries: MockTemplateEntry[];
}

/** 科目列表过滤条件 */
export interface SubjectFilter {
  /** 编码/名称模糊 */
  keyword?: string;
  category?: MockSubjectCategory;
  /** true 仅封存 / false 仅未封存 / 不传全部 */
  sealed?: boolean;
}

/** 科目新增/编辑入参（编辑时科目编码不可改） */
export interface SubjectInput {
  id?: string;
  code: string;
  name: string;
  category: MockSubjectCategory;
  direction: MockDirection;
  isCash: boolean;
  isProfitLoss: boolean;
  auxDimensions: MockAuxDimension[];
}

/** 辅助档案项过滤条件 */
export interface AuxItemFilter {
  dimension?: MockAuxDimension;
  /** 编码/名称模糊 */
  keyword?: string;
}

/** 辅助档案项新增/编辑入参（编辑时维度不可改） */
export interface AuxItemInput {
  id?: string;
  dimension: MockAuxDimension;
  code: string;
  name: string;
}

/** 往来单位对照过滤条件 */
export interface PartnerMappingFilter {
  /** 往来单位编码/名称模糊 */
  keyword?: string;
}

/** 往来单位对照新增/编辑入参 */
export interface PartnerMappingInput {
  id?: string;
  partnerCode: string;
  partnerName: string;
  dimension: 'CUSTOMER' | 'SUPPLIER';
  dimItemId: string;
}

/** 付款账户过滤条件 */
export interface PayAccountFilter {
  type?: MockPayAccountType;
  /** 名称模糊 */
  keyword?: string;
}

/** 付款账户新增/编辑入参 */
export interface PayAccountInput {
  id?: string;
  type: MockPayAccountType;
  name: string;
  accountNo?: string;
  currency: string;
  subjectCode?: string;
}

/** 现金流量项目过滤条件 */
export interface CashFlowItemFilter {
  category?: MockCashFlowCategory;
  /** 编码/名称模糊 */
  keyword?: string;
}

/** 现金流量项目新增/编辑入参 */
export interface CashFlowItemInput {
  id?: string;
  code: string;
  name: string;
  category: MockCashFlowCategory;
}

/** 启停端点请求体（契约 EnabledInput） */
export interface EnabledInput {
  enabled: boolean;
}

/** 科目封存端点请求体（契约 SealSubjectInput） */
export interface SealSubjectInput {
  sealed: boolean;
}

/** 凭证模板列表过滤条件 */
export interface VoucherTemplateFilter {
  /** 编码/名称模糊 */
  keyword?: string;
  applicableType?: MockDocType;
}
