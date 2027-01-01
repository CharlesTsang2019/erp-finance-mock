import {
  entrySubjectIssue,
  entrySubjectOptions,
  isLeafSubject,
  parseSubjectLevel,
  subjectLabel,
  subjectName,
} from '../shared/subject';
import { SEED_SUBJECTS } from '../mock-data/seeds/seedSubjects';
import type { SubjectLike } from '../shared/subject';

/** 最小科目夹具：父级 1002 带下级、1122 封存、1001 普通末级 */
const SUBJECTS: SubjectLike[] = [
  { code: '1001', name: '库存现金', sealed: false },
  { code: '1002', name: '银行存款', sealed: false },
  { code: '100201', name: '基本户', parentCode: '1002', sealed: false },
  { code: '1122', name: '应收账款', sealed: true },
];

describe('FinanceMock 科目纯函数（shared/subject）', () => {
  describe('isLeafSubject', () => {
    it('1002 有下级非末级，100201 与 1001 为末级', () => {
      expect(isLeafSubject(SUBJECTS, '1002')).toBe(false);
      expect(isLeafSubject(SUBJECTS, '100201')).toBe(true);
      expect(isLeafSubject(SUBJECTS, '1001')).toBe(true);
    });

    it('种子科目：1002 有下级非末级，100201 为末级', () => {
      expect(isLeafSubject(SEED_SUBJECTS, '1002')).toBe(false);
      expect(isLeafSubject(SEED_SUBJECTS, '100201')).toBe(true);
    });
  });

  describe('subjectName / subjectLabel', () => {
    it('subjectName：编码→名称；空编码与未知编码返回 undefined；封存科目仍在册', () => {
      expect(subjectName(SUBJECTS, '1001')).toBe('库存现金');
      expect(subjectName(SUBJECTS, undefined)).toBeUndefined();
      expect(subjectName(SUBJECTS, '')).toBeUndefined();
      expect(subjectName(SUBJECTS, '9999')).toBeUndefined();
      expect(subjectName(SUBJECTS, '1122')).toBe('应收账款');
    });

    it('subjectLabel 返回编码＋名称，未知编码原样返回，空编码为空串', () => {
      expect(subjectLabel(SUBJECTS, '1001')).toBe('1001 库存现金');
      expect(subjectLabel(SEED_SUBJECTS, '1001')).toBe('1001 库存现金');
      expect(subjectLabel(SUBJECTS, '9999')).toBe('9999');
      expect(subjectLabel(SUBJECTS, undefined)).toBe('');
    });
  });

  describe('entrySubjectOptions / entrySubjectIssue（记账科目口径，PR #17 F-02）', () => {
    it('entrySubjectOptions 只含未封存的末级科目（排除父级 1002 与封存科目 1122）', () => {
      const codes = entrySubjectOptions(SUBJECTS).map((s) => s.code);
      expect(codes).not.toContain('1002');
      expect(codes).not.toContain('1122');
      expect(codes).toEqual(['1001', '100201']);
      // 种子：排除父级 1002；1001 与 1123 可记账
      const seedCodes = entrySubjectOptions(SEED_SUBJECTS).map((s) => s.code);
      expect(seedCodes).not.toContain('1002');
      expect(seedCodes).toContain('1001');
      expect(seedCodes).toContain('1123');
    });

    it('entrySubjectIssue：不存在/封存/非末级分别给出原因，末级未封存返回 null', () => {
      expect(entrySubjectIssue(SUBJECTS, '1002')).toBe('科目 1002 非末级科目，不能记账');
      expect(entrySubjectIssue(SUBJECTS, '1122')).toBe('科目 1122 已封存，不能记账');
      expect(entrySubjectIssue(SUBJECTS, '9999')).toBe('科目 9999 不存在');
      expect(entrySubjectIssue(SUBJECTS, '1001')).toBeNull();
      expect(entrySubjectIssue(SUBJECTS, '100201')).toBeNull();
    });
  });

  describe('parseSubjectLevel（4-2-2-2）', () => {
    it('4 位一级；每 +2 位升一级，带上级编码', () => {
      expect(parseSubjectLevel('1001')).toEqual({ level: 1 });
      expect(parseSubjectLevel('100201')).toEqual({ level: 2, parentCode: '1002' });
      expect(parseSubjectLevel('10020103')).toEqual({ level: 3, parentCode: '100201' });
      expect(parseSubjectLevel('1002010304')).toEqual({ level: 4, parentCode: '10020103' });
    });

    it('非数字、少于 4 位、奇数位、超过四级均返回 null', () => {
      expect(parseSubjectLevel('10a1')).toBeNull();
      expect(parseSubjectLevel('100')).toBeNull();
      expect(parseSubjectLevel('')).toBeNull();
      expect(parseSubjectLevel('10021')).toBeNull();
      expect(parseSubjectLevel('100201030405')).toBeNull();
    });
  });
});
