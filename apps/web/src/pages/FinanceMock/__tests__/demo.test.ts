import { exportDemo, importDemo, parseSnapshot, resetDemo } from '../mock-data/demo';
import { FIN_MOCK_KEYS, FIN_MOCK_NS, dbGet, dbNextSeq, dbReset, dbSet } from '../mock-data/db';
import { dataOf, messageOf } from './testHelpers';

describe('FinanceMock 演示数据管理（重置／导出／导入）', () => {
  beforeEach(() => {
    dbReset();
  });

  describe('parseSnapshot', () => {
    it('非法 JSON → 「备份文件不是合法 JSON」', () => {
      expect(messageOf(parseSnapshot('{bad'))).toBe('备份文件不是合法 JSON');
    });

    it('非对象（数组／null／标量）→ 「备份文件格式不正确」', () => {
      expect(messageOf(parseSnapshot('[1,2]'))).toBe('备份文件格式不正确');
      expect(messageOf(parseSnapshot('null'))).toBe('备份文件格式不正确');
      expect(messageOf(parseSnapshot('"x"'))).toBe('备份文件格式不正确');
    });

    it('缺种子版本标记 → 「备份文件缺少种子版本信息」', () => {
      const message = messageOf(parseSnapshot(JSON.stringify({ [`${FIN_MOCK_NS}vouchers`]: [] })));
      expect(message).toBe('备份文件缺少种子版本信息');
    });

    it('合法快照返回解析后的对象', () => {
      const backup = { [FIN_MOCK_KEYS.seedVersion]: 1, [`${FIN_MOCK_NS}vouchers`]: [] };
      expect(dataOf(parseSnapshot(JSON.stringify(backup)))).toEqual(backup);
    });
  });

  describe('importDemo', () => {
    it('导入缺种子版本的备份报错且不落任何键', () => {
      dbSet('vouchers', dbGet('vouchers').slice(0, 1));
      const message = messageOf(importDemo(JSON.stringify({ [`${FIN_MOCK_NS}vouchers`]: [] })));
      expect(message).toContain('种子版本');
      // 原数据未被破坏
      expect(dbGet('vouchers')).toHaveLength(1);
    });

    it('导入非法 JSON 报错', () => {
      expect(messageOf(importDemo('{bad'))).toContain('JSON');
    });

    it('导入成功后整包恢复并替换现有键', () => {
      dbSet('vouchers', []);
      const backup = JSON.stringify({
        [FIN_MOCK_KEYS.seedVersion]: 1,
        [`${FIN_MOCK_NS}vouchers`]: [{ id: 'new' }],
        [FIN_MOCK_KEYS.seq]: 7,
      });
      expect(dataOf(importDemo(backup))).toBe(true);
      expect(dbGet('vouchers')).toEqual([{ id: 'new' }]);
      expect(dbNextSeq()).toBe(8);
    });

    it('导出→改动→导入 往返：恢复到导出时的数据与发号计数', () => {
      const exported = JSON.stringify(dataOf(exportDemo()));
      dbSet('vouchers', []);
      dbNextSeq();
      dataOf(importDemo(exported));
      expect(dbGet('vouchers')).toHaveLength(5);
      expect(dbNextSeq()).toBe(6);
    });
  });

  it('resetDemo 回种子', () => {
    dbSet('vouchers', []);
    expect(dataOf(resetDemo())).toBe(true);
    expect(dbGet('vouchers')).toHaveLength(5);
  });

  it('exportDemo 含种子版本标记与集合键', () => {
    const snapshot = dataOf(exportDemo());
    expect(snapshot[FIN_MOCK_KEYS.seedVersion]).toBe(2);
    expect(`${FIN_MOCK_NS}vouchers` in snapshot).toBe(true);
  });
});
