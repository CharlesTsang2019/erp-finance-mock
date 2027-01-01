import { getBook, updateBook } from '../services/bookApi';
import {
  deleteAuxItem,
  deletePartnerMapping,
  listAuxItems,
  listPartnerMappings,
  saveAuxItem,
  savePartnerMapping,
  toggleAuxItem,
} from '../services/auxApi';
import {
  deleteCashFlowItem,
  deletePayAccount,
  listCashFlowItems,
  listPayAccounts,
  saveCashFlowItem,
  savePayAccount,
  togglePayAccount,
} from '../services/basicDataApi';
import {
  enablePeriod,
  listPeriods,
  loadPeriods,
  currentEnabledPeriod,
} from '../services/periodApi';
import { SEED_SETTINGS } from '../mock-data/seeds/seedSettings';

describe('FinanceMock settingsApi（期间/账套/辅助档案/对照/账户/现金流项目）', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('会计期间（P-03）', () => {
    it('种子期间：两个月已结账、当月已启用、下年一季度未启用', async () => {
      const res = await listPeriods();
      expect(res.data).toHaveLength(6);
      expect(res.data[0].id).toBe('2027-03');
      const closed = res.data.filter((p) => p.status === 'CLOSED').map((p) => p.id);
      expect(closed.sort()).toEqual(['2026-10', '2026-11']);
      expect(res.data.find((p) => p.id === '2026-12')?.status).toBe('ENABLED');
      expect(currentEnabledPeriod()).toBe('2026-12');
    });

    it('仅未启用期间可启用；已启用/已结账返回业务失败', async () => {
      const ok = await enablePeriod('2027-01');
      expect(ok.code).toBe(200);
      expect(ok.data.status).toBe('ENABLED');
      const enabled = await enablePeriod('2027-01');
      expect(enabled.code).toBe(500);
      const closed = await enablePeriod('2026-11');
      expect(closed.code).toBe(500);
      const missing = await enablePeriod('2099-01');
      expect(missing.code).toBe(500);
    });

    it('F-01：启用新期间自动停用原期间，全程仅一个 ENABLED，账套启用期间跟随', async () => {
      await enablePeriod('2027-01');
      const enabled = (await listPeriods()).data.filter((p) => p.status === 'ENABLED');
      expect(enabled).toHaveLength(1);
      expect(enabled[0].id).toBe('2027-01');
      expect((await getBook()).data.enabledPeriod).toBe('2027-01');
      expect((await listPeriods()).data.find((p) => p.id === '2026-12')?.status).toBe(
        'NOT_STARTED',
      );
      expect(currentEnabledPeriod()).toBe('2027-01');
    });

    it('F-01：连续切换期间保持单 ENABLED 不变量', async () => {
      await enablePeriod('2027-01');
      await enablePeriod('2027-02');
      await enablePeriod('2027-03');
      const enabled = (await listPeriods()).data.filter((p) => p.status === 'ENABLED');
      expect(enabled).toHaveLength(1);
      expect(enabled[0].id).toBe('2027-03');
      expect((await getBook()).data.enabledPeriod).toBe('2027-03');
      expect(currentEnabledPeriod()).toBe('2027-03');
    });
  });

  describe('账套参数（P-02）', () => {
    it('单账套演示公司种子', async () => {
      const res = await getBook();
      expect(res.data.code).toBe('DEMO');
      expect(res.data.name).toBe('演示公司');
      expect(res.data.enabledPeriod).toBe('2026-12');
      expect(res.data.makerAuditorSeparate).toBe(true);
      expect(res.data.cashFlowRequired).toBe(true);
    });

    it('启用期间必须是已存在且未结账的期间；其余参数可更新', async () => {
      const closed = await updateBook({ enabledPeriod: '2026-11' });
      expect(closed.code).toBe(500);
      const missing = await updateBook({ enabledPeriod: '2099-01' });
      expect(missing.code).toBe(500);
      const ok = await updateBook({ enabledPeriod: '2027-01', name: '演示公司（改）' });
      expect(ok.code).toBe(200);
      const after = await getBook();
      expect(after.data.enabledPeriod).toBe('2027-01');
      expect(after.data.name).toBe('演示公司（改）');
    });

    it('F-01：账套改启用期间即启用切换（未启用期间自动启用、原期间停用）', async () => {
      const res = await updateBook({ enabledPeriod: '2027-02' });
      expect(res.code).toBe(200);
      const periods = (await listPeriods()).data;
      expect(periods.find((p) => p.id === '2027-02')?.status).toBe('ENABLED');
      expect(periods.find((p) => p.id === '2026-12')?.status).toBe('NOT_STARTED');
      expect(periods.filter((p) => p.status === 'ENABLED')).toHaveLength(1);
      expect(currentEnabledPeriod()).toBe('2027-02');
    });
  });

  describe('辅助核算档案（P-05）', () => {
    it('种子 12 项五维度；维度过滤生效', async () => {
      const all = await listAuxItems();
      expect(all.data).toHaveLength(12);
      const customers = await listAuxItems({ dimension: 'CUSTOMER' });
      expect(customers.data.every((a) => a.dimension === 'CUSTOMER')).toBe(true);
      expect(customers.data).toHaveLength(3);
    });

    it('同维度内编码唯一；编辑维度不可改', async () => {
      const dup = await saveAuxItem({ dimension: 'CUSTOMER', code: 'C001', name: '重复客户' });
      expect(dup.code).toBe(500);
      const created = await saveAuxItem({ dimension: 'CUSTOMER', code: 'C004', name: '客户丁' });
      expect(created.code).toBe(200);
      const changed = await saveAuxItem({
        id: 'C004',
        dimension: 'SUPPLIER',
        code: 'C004',
        name: '客户丁',
      });
      expect(changed.code).toBe(500);
    });

    it('被对照引用的档案不能删除；未引用的可删除；停用/启用生效', async () => {
      const referenced = await deleteAuxItem('C001');
      expect(referenced.code).toBe(500);
      expect(referenced.message).toContain('停用');
      await saveAuxItem({ dimension: 'PROJECT', code: 'P003', name: '项目丙' });
      const deleted = await deleteAuxItem('P003');
      expect(deleted.code).toBe(200);
      const off = await toggleAuxItem('P001', false);
      expect(off.data.enabled).toBe(false);
    });
  });

  describe('往来单位对照（P-06）', () => {
    it('种子 3 条对照；档案项维度必须与对照维度一致', async () => {
      const res = await listPartnerMappings();
      expect(res.data).toHaveLength(3);
      const mismatch = await savePartnerMapping({
        partnerCode: 'OLD-S002',
        partnerName: '往来单位丁',
        dimension: 'CUSTOMER',
        dimItemId: 'S002',
      });
      expect(mismatch.code).toBe(500);
    });

    it('停用档案不能建立对照（PR #17 审查项）', async () => {
      await toggleAuxItem('S002', false);
      const disabled = await savePartnerMapping({
        partnerCode: 'OLD-S002',
        partnerName: '往来单位丁',
        dimension: 'SUPPLIER',
        dimItemId: 'S002',
      });
      expect(disabled.code).toBe(500);
      expect(disabled.message).toContain('停用');
    });

    it('复核修复：既有对照沿用停用档案仅改名称仍可保存', async () => {
      await toggleAuxItem('C001', false);
      const renamed = await savePartnerMapping({
        id: 'M001',
        partnerCode: 'OLD-C001',
        partnerName: '往来单位甲（改名）',
        dimension: 'CUSTOMER',
        dimItemId: 'C001',
      });
      expect(renamed.code).toBe(200);
      const hit = (await listPartnerMappings()).data.find((m) => m.id === 'M001');
      expect(hit?.partnerName).toBe('往来单位甲（改名）');
      expect(hit?.dimItemId).toBe('C001');
    });

    it('复核修复：停用档案对照更换为启用档案可以成功', async () => {
      await toggleAuxItem('C001', false);
      const switched = await savePartnerMapping({
        id: 'M001',
        partnerCode: 'OLD-C001',
        partnerName: '往来单位甲',
        dimension: 'CUSTOMER',
        dimItemId: 'C002',
      });
      expect(switched.code).toBe(200);
      const hit = (await listPartnerMappings()).data.find((m) => m.id === 'M001');
      expect(hit?.dimItemId).toBe('C002');
    });

    it('复核修复：停用档案对照更换为其他停用档案必须失败', async () => {
      await toggleAuxItem('C001', false);
      await toggleAuxItem('C003', false);
      const switched = await savePartnerMapping({
        id: 'M001',
        partnerCode: 'OLD-C001',
        partnerName: '往来单位甲',
        dimension: 'CUSTOMER',
        dimItemId: 'C003',
      });
      expect(switched.code).toBe(500);
      expect(switched.message).toContain('停用');
    });

    it('新增/编辑/删除对照；往来单位编码唯一', async () => {
      const created = await savePartnerMapping({
        partnerCode: 'OLD-S002',
        partnerName: '往来单位丁',
        dimension: 'SUPPLIER',
        dimItemId: 'S002',
      });
      expect(created.code).toBe(200);
      const dup = await savePartnerMapping({
        partnerCode: 'OLD-S002',
        partnerName: '重复',
        dimension: 'SUPPLIER',
        dimItemId: 'S002',
      });
      expect(dup.code).toBe(500);
      const deleted = await deletePartnerMapping(created.data.id);
      expect(deleted.code).toBe(200);
      expect((await listPartnerMappings()).data).toHaveLength(3);
    });
  });

  describe('付款方式与银行账户（P-07）', () => {
    it('银行转账必须填账号；对应科目必须存在', async () => {
      const noAccount = await savePayAccount({ type: 'BANK', name: '新账户', currency: 'CNY' });
      expect(noAccount.code).toBe(500);
      const badSubject = await savePayAccount({
        type: 'BANK',
        name: '新账户',
        accountNo: '6222 **** **** 0009',
        currency: 'CNY',
        subjectCode: '9999',
      });
      expect(badSubject.code).toBe(500);
      const ok = await savePayAccount({
        type: 'BANK',
        name: '新账户',
        accountNo: '6222 **** **** 0009',
        currency: 'CNY',
        subjectCode: '100201',
      });
      expect(ok.code).toBe(200);
      expect((await listPayAccounts()).data).toHaveLength(SEED_SETTINGS.payAccounts.length + 1);
    });

    it('停用与删除生效；类型过滤', async () => {
      const off = await togglePayAccount('PAY-001', false);
      expect(off.data.enabled).toBe(false);
      const cashOnly = await listPayAccounts({ type: 'CASH' });
      expect(cashOnly.data.every((a) => a.type === 'CASH')).toBe(true);
      const created = await savePayAccount({ type: 'CASH', name: '备用金', currency: 'CNY' });
      const deleted = await deletePayAccount(created.data.id);
      expect(deleted.code).toBe(200);
    });
  });

  describe('现金流量项目（P-08）', () => {
    it('种子 10 项；编码全局唯一', async () => {
      const all = await listCashFlowItems();
      expect(all.data).toHaveLength(10);
      const dup = await saveCashFlowItem({
        code: 'CF-01',
        name: '重复项目',
        category: 'OPERATION',
      });
      expect(dup.code).toBe(500);
      const created = await saveCashFlowItem({
        code: 'CF-11',
        name: '其他投资活动现金',
        category: 'INVESTING',
      });
      expect(created.code).toBe(200);
      const deleted = await deleteCashFlowItem('CF-11');
      expect(deleted.code).toBe(200);
    });

    it('类别过滤与关键字模糊', async () => {
      const financing = await listCashFlowItems({ category: 'FINANCING' });
      expect(financing.data).toHaveLength(3);
      const byKw = await listCashFlowItems({ keyword: '职工' });
      expect(byKw.data).toHaveLength(1);
    });
  });

  it('bookApi.updateBook 与 periodApi 联动后可回读', async () => {
    await enablePeriod('2027-01');
    const res = await updateBook({ enabledPeriod: '2027-01' });
    expect(res.code).toBe(200);
    expect(loadPeriods().find((p) => p.id === '2027-01')?.status).toBe('ENABLED');
  });
});
