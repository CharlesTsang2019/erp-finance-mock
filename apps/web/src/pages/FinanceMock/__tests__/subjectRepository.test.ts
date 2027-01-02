import { dbGet, dbReset } from '../mock-data/db';
import { MAX_PAGE_SIZE } from '../mock-data/shared/result';
import {
  createSubject,
  deleteSubject,
  listSubjects,
  sealSubject,
  updateSubject,
} from '../mock-data/settings/subject';
import {
  entrySubjectIssue,
  entrySubjectOptions,
  isLeafSubject,
  subjectLabel,
  subjectName,
} from '../shared/subject';
import type { MockSubject, SubjectInput } from '../mock-data/types';
import { dataOf, messageOf, sortedStrings } from './testHelpers';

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

function findByCode(code: string): MockSubject | undefined {
  return dataOf(listSubjects()).list.find((s) => s.code === code);
}

describe('FinanceMock subjectRepository（内存仓库）', () => {
  beforeEach(() => {
    dbReset();
  });

  describe('种子与列表', () => {
    it('默认重灌 21 个种子科目，全部带基础设置域属性', () => {
      const page = dataOf(listSubjects({ size: MAX_PAGE_SIZE }));
      expect(page.list).toHaveLength(21);
      page.list.forEach((s) => {
        expect(typeof s.category).toBe('string');
        expect(typeof s.direction).toBe('string');
        expect(typeof s.isCash).toBe('boolean');
        expect(typeof s.isProfitLoss).toBe('boolean');
        expect(Array.isArray(s.auxDimensions)).toBe(true);
        expect(typeof s.sealed).toBe('boolean');
      });
    });

    it('末级为派生值：1002 有下级非末级，100201 为末级', () => {
      const list = dbGet('subjects');
      expect(isLeafSubject(list, '1002')).toBe(false);
      expect(isLeafSubject(list, '100201')).toBe(true);
    });

    it('往来科目挂接维度：1122 挂客户、2202 挂供应商', () => {
      expect(findByCode('1122')?.auxDimensions).toEqual(['CUSTOMER']);
      expect(findByCode('2202')?.auxDimensions).toEqual(['SUPPLIER']);
    });

    it('列表过滤：keyword 编码/名称模糊、category、sealed', () => {
      const byKw = dataOf(listSubjects({ keyword: '库存' }));
      expect(sortedStrings(byKw.list.map((s) => s.code))).toEqual(['1001', '1405']);
      const byCategory = dataOf(listSubjects({ category: 'PROFIT_LOSS' }));
      expect(byCategory.list).toHaveLength(5);
      const bySealed = dataOf(listSubjects({ sealed: true }));
      expect(bySealed.list).toHaveLength(0);
    });
  });

  describe('新增与编辑', () => {
    it('新增一级科目：4 位编码，level 1，id 即编码', () => {
      const res = createSubject(input({ code: '1401', name: '材料采购' }));
      expect(res.ok).toBe(true);
      const created = dataOf(res);
      expect(created.level).toBe(1);
      expect(created.id).toBe('1401');
      expect(created.parentCode).toBeUndefined();
    });

    it('科目编码必须是纯数字', () => {
      const alpha = createSubject(input({ code: '14a3', name: '含字母编码' }));
      expect(alpha.ok).toBe(false);
      expect(messageOf(alpha)).toContain('纯数字');
      const mixed = createSubject(input({ code: '140a01', name: '二级含字母' }));
      expect(mixed.ok).toBe(false);
    });

    it('新增二级科目：自动推导 parentCode 与 level', () => {
      const res = createSubject(input({ code: '140301', name: '甲材料' }));
      expect(res.ok).toBe(true);
      const created = dataOf(res);
      expect(created.level).toBe(2);
      expect(created.parentCode).toBe('1403');
    });

    it('编码不合法/重复/上级缺失/上级封存都返回业务失败', () => {
      const bad = createSubject(input({ code: '14031' }));
      expect(bad.ok).toBe(false);
      const dup = createSubject(input({ code: '1403' }));
      expect(dup.ok).toBe(false);
      const orphan = createSubject(input({ code: '999901' }));
      expect(orphan.ok).toBe(false);
      sealSubject('1403', true);
      const sealedParent = createSubject(input({ code: '140301' }));
      expect(sealedParent.ok).toBe(false);
      expect(messageOf(sealedParent)).toContain('已封存');
    });

    it('编辑：名称与属性可改，编码不可改', () => {
      const ok = updateSubject(
        '1001',
        input({ id: '1001', code: '1001', name: '库存现金（改）', isCash: false }),
      );
      expect(ok.ok).toBe(true);
      expect(findByCode('1001')?.name).toBe('库存现金（改）');
      expect(findByCode('1001')?.isCash).toBe(false);
      const immutable = updateSubject('1001', input({ id: '1001', code: '1002' }));
      expect(immutable.ok).toBe(false);
      expect(messageOf(immutable)).toContain('不可修改');
    });
  });

  describe('删除与封存', () => {
    it('非末级科目不能删除（1002 有下级；无凭证引用，走末级校验）', () => {
      const res = deleteSubject('1002');
      expect(res.ok).toBe(false);
      expect(messageOf(res)).toContain('下级');
    });

    it('已被凭证使用的科目不能删除（种子凭证引用 1122）', () => {
      const res = deleteSubject('1122');
      expect(res.ok).toBe(false);
      expect(messageOf(res)).toContain('封存');
    });

    it('未使用的末级科目可删除', () => {
      createSubject(input({ code: '140301', name: '甲材料' }));
      const res = deleteSubject('140301');
      expect(res.ok).toBe(true);
      expect(findByCode('140301')).toBeUndefined();
    });

    it('封存/解封生效；封存科目 subjectName 仍可回填', () => {
      const sealed = sealSubject('1403', true);
      expect(dataOf(sealed).sealed).toBe(true);
      expect(subjectName(dbGet('subjects'), '1403')).toBe('原材料');
      const unsealed = sealSubject('1403', false);
      expect(dataOf(unsealed).sealed).toBe(false);
    });
  });

  describe('展示函数', () => {
    it('subjectLabel 返回编码＋名称，未知编码原样返回', () => {
      const list = dbGet('subjects');
      expect(subjectLabel(list, '1001')).toBe('1001 库存现金');
      expect(subjectLabel(list, '9999')).toBe('9999');
      expect(subjectLabel(list, undefined)).toBe('');
    });
  });

  describe('记账科目口径（entrySubjectOptions/entrySubjectIssue）', () => {
    it('entrySubjectOptions 只含未封存的末级科目（排除父级 1002 与封存科目）', () => {
      sealSubject('1122', true);
      const codes = entrySubjectOptions(dbGet('subjects')).map((s) => s.code);
      expect(codes).not.toContain('1002');
      expect(codes).not.toContain('1122');
      expect(codes).toContain('1001');
      expect(codes).toContain('1123');
    });

    it('entrySubjectIssue：不存在/封存/非末级分别给出原因，末级未封存返回 null', () => {
      sealSubject('1122', true);
      const list = dbGet('subjects');
      expect(entrySubjectIssue(list, '1002')).toContain('非末级');
      expect(entrySubjectIssue(list, '1122')).toContain('已封存');
      expect(entrySubjectIssue(list, '9999')).toContain('不存在');
      expect(entrySubjectIssue(list, '1001')).toBeNull();
    });
  });

  it('种子重灌后恢复初始科目（dbReset）', () => {
    createSubject(input({ code: '1401', name: '材料采购' }));
    expect(dataOf(listSubjects({ size: MAX_PAGE_SIZE })).list).toHaveLength(22);
    dbReset();
    expect(dataOf(listSubjects({ size: MAX_PAGE_SIZE })).list).toHaveLength(21);
  });
});
