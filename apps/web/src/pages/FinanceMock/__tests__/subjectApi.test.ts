import { finMockReset } from '../services/storage';
import {
  deleteSubject,
  entrySubjectIssue,
  entrySubjectOptions,
  isLeafSubject,
  listSubjects,
  loadSubjects,
  saveSubject,
  sealSubject,
  subjectLabel,
  subjectName,
} from '../services/subjectApi';
import type { MockSubject, SubjectInput } from '../services/types';

function input(partial: Partial<SubjectInput>): SubjectInput {
  return {
    code: '140301',
    name: '甲材料',
    category: 'ASSET',
    direction: 'DEBIT',
    isCash: false,
    isProfitLoss: false,
    auxDimensions: [],
    ...partial,
  };
}

async function findByCode(code: string): Promise<MockSubject | undefined> {
  const res = await listSubjects();
  return res.data.find((s) => s.code === code);
}

describe('FinanceMock subjectApi', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('种子与列表', () => {
    it('默认回灌 21 个种子科目，全部带基础设置域属性', async () => {
      const res = await listSubjects();
      expect(res.data).toHaveLength(21);
      res.data.forEach((s) => {
        expect(typeof s.category).toBe('string');
        expect(typeof s.direction).toBe('string');
        expect(typeof s.isCash).toBe('boolean');
        expect(typeof s.isProfitLoss).toBe('boolean');
        expect(Array.isArray(s.auxDimensions)).toBe(true);
        expect(typeof s.sealed).toBe('boolean');
      });
    });

    it('末级为派生值：1002 有下级非末级，100201 为末级', () => {
      const list = loadSubjects();
      expect(isLeafSubject(list, '1002')).toBe(false);
      expect(isLeafSubject(list, '100201')).toBe(true);
    });

    it('往来科目挂接维度：1122 挂客户、2202 挂供应商', async () => {
      expect((await findByCode('1122'))?.auxDimensions).toEqual(['CUSTOMER']);
      expect((await findByCode('2202'))?.auxDimensions).toEqual(['SUPPLIER']);
    });

    it('列表过滤：keyword 编码/名称模糊、category、sealed', async () => {
      const byKw = await listSubjects({ keyword: '库存' });
      expect(byKw.data.map((s) => s.code).sort()).toEqual(['1001', '1405']);
      const byCategory = await listSubjects({ category: 'PROFIT_LOSS' });
      expect(byCategory.data).toHaveLength(5);
      const bySealed = await listSubjects({ sealed: true });
      expect(bySealed.data).toHaveLength(0);
    });
  });

  describe('新增与编辑', () => {
    it('新增一级科目：4 位编码，level 1，id 即编码', async () => {
      const res = await saveSubject(input({ code: '1401', name: '材料采购' }));
      expect(res.code).toBe(200);
      expect(res.data.level).toBe(1);
      expect(res.data.id).toBe('1401');
      expect(res.data.parentCode).toBeUndefined();
    });

    it('科目编码必须是纯数字（PR #17 审查项）', async () => {
      const alpha = await saveSubject(input({ code: '14a3', name: '含字母编码' }));
      expect(alpha.code).toBe(500);
      expect(alpha.message).toContain('纯数字');
      const mixed = await saveSubject(input({ code: '140a01', name: '二级含字母' }));
      expect(mixed.code).toBe(500);
    });

    it('新增二级科目：自动推导 parentCode 与 level', async () => {
      const res = await saveSubject(input({ code: '140301', name: '甲材料' }));
      expect(res.code).toBe(200);
      expect(res.data.level).toBe(2);
      expect(res.data.parentCode).toBe('1403');
    });

    it('编码不合法/重复/上级缺失/上级封存都返回业务失败', async () => {
      const bad = await saveSubject(input({ code: '14031' }));
      expect(bad.code).toBe(500);
      const dup = await saveSubject(input({ code: '1403' }));
      expect(dup.code).toBe(500);
      const orphan = await saveSubject(input({ code: '999901' }));
      expect(orphan.code).toBe(500);
      await sealSubject('1403', true);
      const sealedParent = await saveSubject(input({ code: '140301' }));
      expect(sealedParent.code).toBe(500);
      expect(sealedParent.message).toContain('已封存');
    });

    it('编辑：名称与属性可改，编码不可改', async () => {
      const ok = await saveSubject(
        input({ id: '1001', code: '1001', name: '库存现金（改）', isCash: false }),
      );
      expect(ok.code).toBe(200);
      expect((await findByCode('1001'))?.name).toBe('库存现金（改）');
      expect((await findByCode('1001'))?.isCash).toBe(false);
      const immutable = await saveSubject(input({ id: '1001', code: '1002' }));
      expect(immutable.code).toBe(500);
    });
  });

  describe('删除与封存', () => {
    it('非末级科目不能删除（1002 有下级；无凭证引用，走末级校验）', async () => {
      const res = await deleteSubject('1002');
      expect(res.code).toBe(500);
      expect(res.message).toContain('下级');
    });

    it('已被凭证使用的科目不能删除（种子凭证引用 1122）', async () => {
      const res = await deleteSubject('1122');
      expect(res.code).toBe(500);
      expect(res.message).toContain('封存');
    });

    it('未使用的末级科目可删除', async () => {
      await saveSubject(input({ code: '140301', name: '甲材料' }));
      const res = await deleteSubject('140301');
      expect(res.code).toBe(200);
      expect(await findByCode('140301')).toBeUndefined();
    });

    it('封存/解封生效；封存科目 subjectName 仍可回填', async () => {
      const sealed = await sealSubject('1403', true);
      expect(sealed.data.sealed).toBe(true);
      expect(subjectName('1403')).toBe('原材料');
      const unsealed = await sealSubject('1403', false);
      expect(unsealed.data.sealed).toBe(false);
    });
  });

  describe('展示函数', () => {
    it('subjectLabel 返回编码＋名称，未知编码原样返回', () => {
      expect(subjectLabel('1001')).toBe('1001 库存现金');
      expect(subjectLabel('9999')).toBe('9999');
      expect(subjectLabel(undefined)).toBe('');
    });
  });

  describe('记账科目口径（PR #17 F-02：entrySubjectOptions/entrySubjectIssue）', () => {
    it('entrySubjectOptions 只含未封存的末级科目（排除父级 1002 与封存科目）', async () => {
      await sealSubject('1122', true);
      const codes = entrySubjectOptions().map((s) => s.code);
      expect(codes).not.toContain('1002');
      expect(codes).not.toContain('1122');
      expect(codes).toContain('1001');
      expect(codes).toContain('1123');
    });

    it('entrySubjectIssue：不存在/封存/非末级分别给出原因，末级未封存返回 null', async () => {
      await sealSubject('1122', true);
      expect(entrySubjectIssue('1002')).toContain('非末级');
      expect(entrySubjectIssue('1122')).toContain('已封存');
      expect(entrySubjectIssue('9999')).toContain('不存在');
      expect(entrySubjectIssue('1001')).toBeNull();
    });
  });

  it('种子重灌后恢复初始科目（finMockReset）', async () => {
    await saveSubject(input({ code: '1401', name: '材料采购' }));
    expect((await listSubjects()).data).toHaveLength(22);
    finMockReset();
    expect((await listSubjects()).data).toHaveLength(21);
  });
});
