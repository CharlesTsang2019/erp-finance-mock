/**
 * 通用 Excel 导出工具。
 *
 * SheetJS 社区版预设单元格格式必须先撑开 !ref 再逐格设 z（不撑范围会得到假阴性）：
 * 本工具 buildWorkbook 直接手工构建单元格并全程显式 !ref。
 */
import * as XLSX from 'xlsx';

/** 列类型：text=强制文本（编号/日期/电话/账号/税号等）；amount=数值单元格（#,##0.00）；缺省 auto（数字保留数字、其余文本）。 */
export type ExcelColumnType = 'text' | 'amount';

export interface ExcelColumn {
  key: string;
  title: string;
  type?: ExcelColumnType;
  width?: number;
}

export interface ExcelSheet {
  name: string;
  columns: ExcelColumn[];
  rows: Record<string, unknown>[];
}

/** Sheet 名清洗：去非法字符、截 31 字符（Excel 硬限制）。 */
function sanitizeSheetName(name: string, fallback: string): string {
  const cleaned = (name || '').replace(/[\\/?*[\]:]/g, ' ').trim();
  const base = cleaned || fallback;
  return base.slice(0, 31);
}

function buildCell(column: ExcelColumn, value: unknown): XLSX.CellObject {
  if (column.type === 'amount') {
    const num = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(num)) {
      return { t: 'n', v: num, z: '#,##0.00' };
    }
    return { t: 's', v: value === null || value === undefined ? '' : String(value) };
  }
  if (typeof value === 'number' && column.type !== 'text') {
    return { t: 'n', v: value };
  }
  return { t: 's', v: value === null || value === undefined ? '' : String(value) };
}

/** 组装工作簿（纯函数，便于单测回读断言）。 */
export function buildWorkbook(sheets: ExcelSheet[]): XLSX.WorkBook {
  const workbook: XLSX.WorkBook = { SheetNames: [], Sheets: {} };
  sheets.forEach((sheet, sheetIndex) => {
    const worksheet: XLSX.WorkSheet = {};
    // 先撑开 !ref（含表头行），再逐格填充——顺序是文本格式生效的前提
    worksheet['!ref'] = XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: Math.max(sheet.rows.length, 0), c: Math.max(sheet.columns.length - 1, 0) },
    });
    sheet.columns.forEach((column, c) => {
      worksheet[XLSX.utils.encode_cell({ r: 0, c })] = { t: 's', v: column.title };
    });
    sheet.rows.forEach((row, r) => {
      sheet.columns.forEach((column, c) => {
        worksheet[XLSX.utils.encode_cell({ r: r + 1, c })] = buildCell(column, row?.[column.key]);
      });
    });
    worksheet['!cols'] = sheet.columns.map((column) => ({
      wch: column.width ?? Math.max(column.title.length * 2 + 2, 10),
    }));
    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      sanitizeSheetName(sheet.name, `Sheet${sheetIndex + 1}`),
    );
  });
  return workbook;
}

/** 组装并触发浏览器下载。 */
export function downloadExcelWorkbook(options: { fileName: string; sheets: ExcelSheet[] }): void {
  const workbook = buildWorkbook(options.sheets);
  XLSX.writeFile(workbook, options.fileName);
}
