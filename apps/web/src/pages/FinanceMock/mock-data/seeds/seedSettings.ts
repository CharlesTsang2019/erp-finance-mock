import { DEFAULT_PERIOD } from '../../shared/config';
import type {
  MockAuxItem,
  MockBook,
  MockCashFlowItem,
  MockPartnerMapping,
  MockPayAccount,
  MockPeriod,
} from '../types';

/**
 * 基础设置域种子（账套参数、会计期间、辅助核算档案、往来单位对照、付款账户、现金流量项目）。
 * 全部为虚构演示样例，不涉及任何真实公司与账户信息；账号为脱敏形态。
 */
export const SEED_SETTINGS = {
  /** 账套参数（单账套演示） */
  book: {
    id: 'demo',
    code: 'DEMO',
    name: '演示公司',
    standard: '小企业会计准则',
    enabledPeriod: DEFAULT_PERIOD,
    subjectLevelPattern: '4-2-2-2',
    voucherNoMode: '按期间连续',
    autoPostAfterAudit: false,
    makerAuditorSeparate: true,
    cashFlowRequired: true,
    ledgerIncludeUnposted: false,
    postAllBeforeClose: true,
    negativeReclass: true,
    updatedAt: '2026-12-01 08:00:00',
  } as MockBook,

  /** 会计期间：两个月已结账、当月已启用（与凭证种子期间一致）、下年一季度未启用 */
  periods: [
    { id: '2026-10', yearMonth: '2026-10', status: 'CLOSED' },
    { id: '2026-11', yearMonth: '2026-11', status: 'CLOSED' },
    { id: '2026-12', yearMonth: '2026-12', status: 'ENABLED' },
    { id: '2027-01', yearMonth: '2027-01', status: 'NOT_STARTED' },
    { id: '2027-02', yearMonth: '2027-02', status: 'NOT_STARTED' },
    { id: '2027-03', yearMonth: '2027-03', status: 'NOT_STARTED' },
  ] as MockPeriod[],

  /** 辅助核算档案：客户/供应商/部门/员工/项目五个维度（虚构样例） */
  auxItems: [
    { id: 'C001', dimension: 'CUSTOMER', code: 'C001', name: '客户甲', enabled: true },
    { id: 'C002', dimension: 'CUSTOMER', code: 'C002', name: '客户乙', enabled: true },
    { id: 'C003', dimension: 'CUSTOMER', code: 'C003', name: '客户丙', enabled: true },
    { id: 'S001', dimension: 'SUPPLIER', code: 'S001', name: '供应商甲', enabled: true },
    { id: 'S002', dimension: 'SUPPLIER', code: 'S002', name: '供应商乙', enabled: true },
    { id: 'D001', dimension: 'DEPARTMENT', code: 'D001', name: '销售部', enabled: true },
    { id: 'D002', dimension: 'DEPARTMENT', code: 'D002', name: '财务部', enabled: true },
    { id: 'D003', dimension: 'DEPARTMENT', code: 'D003', name: '生产部', enabled: true },
    { id: 'E001', dimension: 'EMPLOYEE', code: 'E001', name: '员工甲', enabled: true },
    { id: 'E002', dimension: 'EMPLOYEE', code: 'E002', name: '员工乙', enabled: true },
    { id: 'P001', dimension: 'PROJECT', code: 'P001', name: '项目甲', enabled: true },
    { id: 'P002', dimension: 'PROJECT', code: 'P002', name: '项目乙', enabled: true },
  ] as MockAuxItem[],

  /** 往来单位对照：旧系统往来单位 → 辅助档案项（演示样例） */
  partnerMappings: [
    {
      id: 'M001',
      partnerCode: 'OLD-C001',
      partnerName: '往来单位甲',
      dimension: 'CUSTOMER',
      dimItemId: 'C001',
      enabled: true,
    },
    {
      id: 'M002',
      partnerCode: 'OLD-C002',
      partnerName: '往来单位乙',
      dimension: 'CUSTOMER',
      dimItemId: 'C002',
      enabled: true,
    },
    {
      id: 'M003',
      partnerCode: 'OLD-S001',
      partnerName: '往来单位丙',
      dimension: 'SUPPLIER',
      dimItemId: 'S001',
      enabled: true,
    },
  ] as MockPartnerMapping[],

  /** 付款方式与账户：现金、银行转账、承兑（账号脱敏；对应科目为银行存款二级/库存现金） */
  payAccounts: [
    {
      id: 'PAY-001',
      type: 'CASH',
      name: '现金',
      currency: 'CNY',
      subjectCode: '1001',
      enabled: true,
    },
    {
      id: 'PAY-002',
      type: 'BANK',
      name: '工行账户',
      accountNo: '6222 **** **** 0001',
      currency: 'CNY',
      subjectCode: '100201',
      enabled: true,
    },
    {
      id: 'PAY-003',
      type: 'BANK',
      name: '建行账户',
      accountNo: '6222 **** **** 0002',
      currency: 'CNY',
      subjectCode: '100202',
      enabled: true,
    },
    {
      id: 'PAY-004',
      type: 'ACCEPTANCE',
      name: '银行承兑汇票',
      currency: 'CNY',
      enabled: true,
    },
  ] as MockPayAccount[],

  /** 现金流量项目：经营/投资/筹资常用项目（虚构样例） */
  cashFlowItems: [
    { id: 'CF-01', code: 'CF-01', name: '销售商品、提供劳务收到的现金', category: 'OPERATION' },
    { id: 'CF-02', code: 'CF-02', name: '收到的其他与经营活动有关的现金', category: 'OPERATION' },
    { id: 'CF-03', code: 'CF-03', name: '购买商品、接受劳务支付的现金', category: 'OPERATION' },
    { id: 'CF-04', code: 'CF-04', name: '支付给职工以及为职工支付的现金', category: 'OPERATION' },
    { id: 'CF-05', code: 'CF-05', name: '支付的各项税费', category: 'OPERATION' },
    {
      id: 'CF-06',
      code: 'CF-06',
      name: '购建固定资产、无形资产和其他长期资产支付的现金',
      category: 'INVESTING',
    },
    { id: 'CF-07', code: 'CF-07', name: '收回投资收到的现金', category: 'INVESTING' },
    { id: 'CF-08', code: 'CF-08', name: '吸收投资收到的现金', category: 'FINANCING' },
    { id: 'CF-09', code: 'CF-09', name: '偿还借款支付的现金', category: 'FINANCING' },
    {
      id: 'CF-10',
      code: 'CF-10',
      name: '分配股利、利润或偿付利息支付的现金',
      category: 'FINANCING',
    },
  ] as MockCashFlowItem[],
};
