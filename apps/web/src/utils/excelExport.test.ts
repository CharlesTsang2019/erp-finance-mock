import { buildWorkbook, type ExcelSheet } from './excelExport';
import * as XLSX from 'xlsx';

const columns: ExcelSheet['columns'] = [
  { key: 'name', title: '客户名称' },
  { key: 'applyNo', title: '申请编号', type: 'text' },
  { key: 'amount', title: '金额', type: 'amount' },
  { key: 'count', title: '数量' },
];

describe('buildWorkbook', () => {
  it('表头行+数据行，!ref 按行数撑开', () => {
    const workbook = buildWorkbook([
      { name: '单据', columns, rows: [{ name: '示例', applyNo: '0001', amount: 2, count: 3 }] },
    ]);
    expect(workbook.SheetNames).toEqual(['单据']);
    const sheet = workbook.Sheets['单据'];
    expect(sheet['!ref']).toBe('A1:D2');
    expect(sheet.A1).toEqual({ t: 's', v: '客户名称' });
    expect(sheet.A2).toEqual({ t: 's', v: '示例' });
  });

  it('text 列强制文本（t=s 保前导零），amount 列数值单元格带 #,##0.00', () => {
    const workbook = buildWorkbook([
      { name: '单据', columns, rows: [{ name: '示例', applyNo: '0086', amount: '2', count: 5 }] },
    ]);
    const sheet = workbook.Sheets['单据'];
    expect(sheet.B2).toEqual({ t: 's', v: '0086' });
    expect(sheet.C2?.t).toBe('n');
    expect((sheet.C2 as XLSX.CellObject).z).toBe('#,##0.00');
    expect((sheet.C2 as XLSX.CellObject).v).toBe(2);
    expect(sheet.D2).toEqual({ t: 'n', v: 5 });
  });

  it('amount 列非数值脏串回落文本；null 输出空串占位', () => {
    const workbook = buildWorkbook([
      {
        name: '单据',
        columns,
        rows: [{ name: null, applyNo: '待定', amount: '免费', count: undefined }],
      },
    ]);
    const sheet = workbook.Sheets['单据'];
    expect(sheet.A2).toEqual({ t: 's', v: '' });
    expect(sheet.C2).toEqual({ t: 's', v: '免费' });
    expect(sheet.D2).toEqual({ t: 's', v: '' });
  });

  it('多页签与 Sheet 名清洗（非法字符替换、超 31 字符截断、空名回落）', () => {
    const workbook = buildWorkbook([
      { name: '单据', columns, rows: [] },
      { name: '明/细:页签*很长很长很长很长很长很长很长很长很长很长很长很长', columns, rows: [] },
      { name: '', columns, rows: [] },
    ]);
    expect(workbook.SheetNames).toEqual([
      '单据',
      '明 细 页签 很长很长很长很长很长很长很长很长很长很长很长很长',
      'Sheet3',
    ]);
    expect(workbook.Sheets['单据']['!ref']).toBe('A1:D1');
  });
});
