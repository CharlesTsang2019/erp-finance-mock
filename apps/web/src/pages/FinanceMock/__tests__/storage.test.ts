import {
  FIN_MOCK_KEYS,
  FIN_MOCK_NS,
  finMockExport,
  finMockImport,
  finMockLoad,
  finMockNextSeq,
  finMockReset,
  finMockSave,
} from '../services/storage';
import { FIN_MOCK_SEED_VERSION } from '../constants';

describe('FinanceMock storage 基座', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('finMockLoad', () => {
    it('键缺失时写种子并返回种子值', () => {
      const seed = () => [1, 2, 3];
      const value = finMockLoad('finMock.demo', seed);
      expect(value).toEqual([1, 2, 3]);
      expect(JSON.parse(localStorage.getItem('finMock.demo') ?? 'null')).toEqual([1, 2, 3]);
    });

    it('键损坏（非法 JSON）时写种子并返回种子值', () => {
      localStorage.setItem('finMock.demo', '{not-json');
      const value = finMockLoad('finMock.demo', () => ({ ok: true }));
      expect(value).toEqual({ ok: true });
      expect(JSON.parse(localStorage.getItem('finMock.demo') ?? 'null')).toEqual({ ok: true });
    });

    it('键存在时直接读出已存值（不写种子）', () => {
      localStorage.setItem('finMock.demo', JSON.stringify({ ok: false }));
      const value = finMockLoad('finMock.demo', () => ({ ok: true }));
      expect(value).toEqual({ ok: false });
    });
  });

  describe('finMockSave / finMockLoad 往返', () => {
    it('整键覆盖保存后可读回', () => {
      finMockSave('finMock.demo', { a: 1 });
      expect(finMockLoad('finMock.demo', () => ({}))).toEqual({ a: 1 });
      finMockSave('finMock.demo', { a: 2 });
      expect(finMockLoad('finMock.demo', () => ({}))).toEqual({ a: 2 });
    });
  });

  describe('finMockNextSeq', () => {
    it('起号 1 并递增', () => {
      expect(finMockNextSeq()).toBe(1);
      expect(finMockNextSeq()).toBe(2);
      expect(finMockNextSeq()).toBe(3);
    });

    it('重置后重新起号 1', () => {
      finMockNextSeq();
      finMockNextSeq();
      finMockReset();
      expect(finMockNextSeq()).toBe(1);
    });
  });

  describe('finMockReset', () => {
    it('清全部 finMock.* 键并重灌种子版本标记', () => {
      finMockSave('finMock.subjects', [{ id: 'x' }]);
      finMockSave('finMock.vouchers', []);
      localStorage.setItem('other.key', 'keep-me');
      finMockReset();
      expect(localStorage.getItem('finMock.subjects')).toBeNull();
      expect(localStorage.getItem('finMock.vouchers')).toBeNull();
      expect(JSON.parse(localStorage.getItem(FIN_MOCK_KEYS.seedVersion) ?? 'null')).toBe(
        FIN_MOCK_SEED_VERSION,
      );
      expect(localStorage.getItem('other.key')).toBe('keep-me');
    });
  });

  describe('finMockExport / finMockImport', () => {
    it('导出快照含种子版本标记与全部 finMock.* 键', () => {
      finMockReset(); // 写入种子版本标记
      finMockSave('finMock.subjects', [{ id: '1001' }]);
      finMockNextSeq();
      const snapshot = finMockExport();
      const parsed = JSON.parse(snapshot) as Record<string, unknown>;
      expect('finMock.__seedVersion' in parsed).toBe(true);
      expect('finMock.__seq' in parsed).toBe(true);
      expect('finMock.subjects' in parsed).toBe(true);
    });

    it('导入缺少种子版本标记的备份时报错且不落任何键', () => {
      finMockReset();
      finMockSave('finMock.subjects', [{ id: '1001' }]);
      expect(() => finMockImport(JSON.stringify({ 'finMock.vouchers': [] }))).toThrow(/种子版本/);
      // 原数据未被破坏
      expect(finMockLoad('finMock.subjects', () => [])).toEqual([{ id: '1001' }]);
    });

    it('导入非法 JSON 报错', () => {
      expect(() => finMockImport('{bad')).toThrow(/JSON/);
    });

    it('导入成功后整包恢复并替换现有键', () => {
      finMockSave('finMock.subjects', [{ id: 'old' }]);
      const backup = JSON.stringify({
        'finMock.__seedVersion': 1,
        'finMock.subjects': [{ id: 'new' }],
        'finMock.__seq': 7,
      });
      finMockImport(backup);
      expect(finMockLoad('finMock.subjects', () => [])).toEqual([{ id: 'new' }]);
      expect(finMockNextSeq()).toBe(8);
    });

    it('导入时拒绝非 finMock.* 前缀键（防注入任意键）', () => {
      const backup = JSON.stringify({
        'finMock.__seedVersion': 1,
        'evil.key': 'injected',
      });
      finMockImport(backup);
      expect(localStorage.getItem('evil.key')).toBeNull();
    });
  });

  it('所有受管键都带 finMock. 前缀', () => {
    Object.values(FIN_MOCK_KEYS).forEach((key) => {
      expect(key.startsWith(FIN_MOCK_NS)).toBe(true);
    });
  });
});
