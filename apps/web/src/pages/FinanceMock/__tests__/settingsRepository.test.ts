import { dbGet, dbReset } from '../mock-data/db';
import {
  createAuxItem,
  deleteAuxItem,
  listAuxItems,
  toggleAuxItem,
  updateAuxItem,
} from '../mock-data/settings/auxItem';
import { getBook, updateBook } from '../mock-data/settings/book';
import {
  createCashFlowItem,
  deleteCashFlowItem,
  listCashFlowItems,
} from '../mock-data/settings/cashFlowItem';
import {
  createPartnerMapping,
  deletePartnerMapping,
  listPartnerMappings,
  updatePartnerMapping,
} from '../mock-data/settings/partnerMapping';
import {
  createPaymentAccount,
  deletePaymentAccount,
  listPaymentAccounts,
  togglePaymentAccount,
} from '../mock-data/settings/payAccount';
import { enablePeriod, listPeriods } from '../mock-data/settings/period';
import { SEED_SETTINGS } from '../mock-data/seeds/seedSettings';
import { dataOf, messageOf, sortedStrings } from './testHelpers';

describe('FinanceMock settingsRepository（期间/账套/辅助档案/对照/账户/现金流项目）', () => {
  beforeEach(() => {
    dbReset();
  });

  describe('会计期间（P-03）', () => {
    it('种子期间：两个月已结账、当月已启用、下年一季度未启用', () => {
      const page = dataOf(listPeriods());
      expect(page.list).toHaveLength(6);
      expect(page.list[0].id).toBe('2027-03');
      const closed = page.list.filter((p) => p.status === 'CLOSED').map((p) => p.id);
      expect(sortedStrings(closed)).toEqual(['2026-10', '2026-11']);
      expect(page.list.find((p) => p.id === '2026-12')?.status).toBe('ENABLED');
      // 唯一已启用期间＝账套启用期间（不变量以账套参数为锚核对）
      expect(dataOf(getBook()).enabledPeriod).toBe('2026-12');
    });

    it('仅未启用期间可启用；已启用/已结账返回业务失败', () => {
      const ok = enablePeriod('2027-01');
      expect(ok.ok).toBe(true);
      expect(dataOf(ok).status).toBe('ENABLED');
      const enabled = enablePeriod('2027-01');
      expect(enabled.ok).toBe(false);
      const closed = enablePeriod('2026-11');
      expect(closed.ok).toBe(false);
      const missing = enablePeriod('2099-01');
      expect(missing.ok).toBe(false);
    });

    it('启用新期间自动停用原期间，全程仅一个 ENABLED，账套启用期间跟随', () => {
      enablePeriod('2027-01');
      const enabled = dataOf(listPeriods()).list.filter((p) => p.status === 'ENABLED');
      expect(enabled).toHaveLength(1);
      expect(enabled[0].id).toBe('2027-01');
      expect(dataOf(getBook()).enabledPeriod).toBe('2027-01');
      expect(dataOf(listPeriods()).list.find((p) => p.id === '2026-12')?.status).toBe(
        'NOT_STARTED',
      );
    });

    it('连续切换期间保持单 ENABLED 不变量', () => {
      enablePeriod('2027-01');
      enablePeriod('2027-02');
      enablePeriod('2027-03');
      const enabled = dataOf(listPeriods()).list.filter((p) => p.status === 'ENABLED');
      expect(enabled).toHaveLength(1);
      expect(enabled[0].id).toBe('2027-03');
      expect(dataOf(getBook()).enabledPeriod).toBe('2027-03');
    });
  });

  describe('账套参数（P-02）', () => {
    it('单账套演示公司种子', () => {
      const res = getBook();
      expect(res.ok).toBe(true);
      const book = dataOf(res);
      expect(book.code).toBe('DEMO');
      expect(book.name).toBe('演示公司');
      expect(book.enabledPeriod).toBe('2026-12');
      expect(book.makerAuditorSeparate).toBe(true);
      expect(book.cashFlowRequired).toBe(true);
    });

    it('启用期间必须是已存在且未结账的期间；其余参数可更新', () => {
      const closed = updateBook({ enabledPeriod: '2026-11' });
      expect(closed.ok).toBe(false);
      const missing = updateBook({ enabledPeriod: '2099-01' });
      expect(missing.ok).toBe(false);
      const ok = updateBook({ enabledPeriod: '2027-01', name: '演示公司（改）' });
      expect(ok.ok).toBe(true);
      const after = dataOf(getBook());
      expect(after.enabledPeriod).toBe('2027-01');
      expect(after.name).toBe('演示公司（改）');
    });

    it('账套改启用期间即启用切换（未启用期间自动启用、原期间停用）', () => {
      const res = updateBook({ enabledPeriod: '2027-02' });
      expect(res.ok).toBe(true);
      const periods = dataOf(listPeriods()).list;
      expect(periods.find((p) => p.id === '2027-02')?.status).toBe('ENABLED');
      expect(periods.find((p) => p.id === '2026-12')?.status).toBe('NOT_STARTED');
      expect(periods.filter((p) => p.status === 'ENABLED')).toHaveLength(1);
    });
  });

  describe('辅助核算档案（P-05）', () => {
    it('种子 12 项五维度；维度过滤生效', () => {
      const all = dataOf(listAuxItems());
      expect(all.list).toHaveLength(12);
      const customers = dataOf(listAuxItems({ dimension: 'CUSTOMER' }));
      expect(customers.list.every((a) => a.dimension === 'CUSTOMER')).toBe(true);
      expect(customers.list).toHaveLength(3);
    });

    it('同维度内编码唯一；编辑维度不可改', () => {
      const dup = createAuxItem({ dimension: 'CUSTOMER', code: 'C001', name: '重复客户' });
      expect(dup.ok).toBe(false);
      const created = createAuxItem({ dimension: 'CUSTOMER', code: 'C004', name: '客户丁' });
      expect(created.ok).toBe(true);
      const changed = updateAuxItem('C004', {
        dimension: 'SUPPLIER',
        code: 'C004',
        name: '客户丁',
      });
      expect(changed.ok).toBe(false);
    });

    it('被对照引用的档案不能删除；未引用的可删除；停用/启用生效', () => {
      const referenced = deleteAuxItem('C001');
      expect(referenced.ok).toBe(false);
      expect(messageOf(referenced)).toContain('停用');
      createAuxItem({ dimension: 'PROJECT', code: 'P003', name: '项目丙' });
      const deleted = deleteAuxItem('P003');
      expect(deleted.ok).toBe(true);
      const off = toggleAuxItem('P001', false);
      expect(dataOf(off).enabled).toBe(false);
    });
  });

  describe('往来单位对照（P-06）', () => {
    it('种子 3 条对照；档案项维度必须与对照维度一致', () => {
      const res = listPartnerMappings();
      expect(dataOf(res).list).toHaveLength(3);
      const mismatch = createPartnerMapping({
        partnerCode: 'OLD-S002',
        partnerName: '往来单位丁',
        dimension: 'CUSTOMER',
        dimItemId: 'S002',
      });
      expect(mismatch.ok).toBe(false);
    });

    it('停用档案不能建立对照', () => {
      toggleAuxItem('S002', false);
      const disabled = createPartnerMapping({
        partnerCode: 'OLD-S002',
        partnerName: '往来单位丁',
        dimension: 'SUPPLIER',
        dimItemId: 'S002',
      });
      expect(disabled.ok).toBe(false);
      expect(messageOf(disabled)).toContain('停用');
    });

    it('既有对照沿用停用档案仅改名称仍可保存', () => {
      toggleAuxItem('C001', false);
      const renamed = updatePartnerMapping('M001', {
        partnerCode: 'OLD-C001',
        partnerName: '往来单位甲（改名）',
        dimension: 'CUSTOMER',
        dimItemId: 'C001',
      });
      expect(renamed.ok).toBe(true);
      const hit = dataOf(listPartnerMappings()).list.find((m) => m.id === 'M001');
      expect(hit?.partnerName).toBe('往来单位甲（改名）');
      expect(hit?.dimItemId).toBe('C001');
    });

    it('停用档案对照更换为启用档案可以成功', () => {
      toggleAuxItem('C001', false);
      const switched = updatePartnerMapping('M001', {
        partnerCode: 'OLD-C001',
        partnerName: '往来单位甲',
        dimension: 'CUSTOMER',
        dimItemId: 'C002',
      });
      expect(switched.ok).toBe(true);
      const hit = dataOf(listPartnerMappings()).list.find((m) => m.id === 'M001');
      expect(hit?.dimItemId).toBe('C002');
    });

    it('停用档案对照更换为其他停用档案必须失败', () => {
      toggleAuxItem('C001', false);
      toggleAuxItem('C003', false);
      const switched = updatePartnerMapping('M001', {
        partnerCode: 'OLD-C001',
        partnerName: '往来单位甲',
        dimension: 'CUSTOMER',
        dimItemId: 'C003',
      });
      expect(switched.ok).toBe(false);
      expect(messageOf(switched)).toContain('停用');
    });

    it('新增/编辑/删除对照；往来单位编码唯一', () => {
      const created = createPartnerMapping({
        partnerCode: 'OLD-S002',
        partnerName: '往来单位丁',
        dimension: 'SUPPLIER',
        dimItemId: 'S002',
      });
      expect(created.ok).toBe(true);
      const dup = createPartnerMapping({
        partnerCode: 'OLD-S002',
        partnerName: '重复',
        dimension: 'SUPPLIER',
        dimItemId: 'S002',
      });
      expect(dup.ok).toBe(false);
      const deleted = deletePartnerMapping(dataOf(created).id);
      expect(deleted.ok).toBe(true);
      expect(dataOf(listPartnerMappings()).list).toHaveLength(3);
    });
  });

  describe('付款方式与银行账户（P-07）', () => {
    it('银行转账必须填账号；对应科目必须存在', () => {
      const noAccount = createPaymentAccount({ type: 'BANK', name: '新账户', currency: 'CNY' });
      expect(noAccount.ok).toBe(false);
      const badSubject = createPaymentAccount({
        type: 'BANK',
        name: '新账户',
        accountNo: '6222 **** **** 0009',
        currency: 'CNY',
        subjectCode: '9999',
      });
      expect(badSubject.ok).toBe(false);
      const ok = createPaymentAccount({
        type: 'BANK',
        name: '新账户',
        accountNo: '6222 **** **** 0009',
        currency: 'CNY',
        subjectCode: '100201',
      });
      expect(ok.ok).toBe(true);
      expect(dataOf(listPaymentAccounts()).list).toHaveLength(SEED_SETTINGS.payAccounts.length + 1);
    });

    it('停用与删除生效；类型过滤', () => {
      const off = togglePaymentAccount('PAY-001', false);
      expect(dataOf(off).enabled).toBe(false);
      const cashOnly = dataOf(listPaymentAccounts({ type: 'CASH' }));
      expect(cashOnly.list.every((a) => a.type === 'CASH')).toBe(true);
      const created = createPaymentAccount({ type: 'CASH', name: '备用金', currency: 'CNY' });
      const deleted = deletePaymentAccount(dataOf(created).id);
      expect(deleted.ok).toBe(true);
    });
  });

  describe('现金流量项目（P-08）', () => {
    it('种子 10 项；编码全局唯一', () => {
      const all = dataOf(listCashFlowItems());
      expect(all.list).toHaveLength(10);
      const dup = createCashFlowItem({
        code: 'CF-01',
        name: '重复项目',
        category: 'OPERATION',
      });
      expect(dup.ok).toBe(false);
      const created = createCashFlowItem({
        code: 'CF-11',
        name: '其他投资活动现金',
        category: 'INVESTING',
      });
      expect(created.ok).toBe(true);
      const deleted = deleteCashFlowItem('CF-11');
      expect(deleted.ok).toBe(true);
    });

    it('类别过滤与关键字模糊', () => {
      const financing = dataOf(listCashFlowItems({ category: 'FINANCING' }));
      expect(financing.list).toHaveLength(3);
      const byKw = dataOf(listCashFlowItems({ keyword: '职工' }));
      expect(byKw.list).toHaveLength(1);
    });
  });

  it('账套与期间联动后可回读', () => {
    enablePeriod('2027-01');
    const res = updateBook({ enabledPeriod: '2027-01' });
    expect(res.ok).toBe(true);
    expect(dbGet('periods').find((p) => p.id === '2027-01')?.status).toBe('ENABLED');
  });
});
