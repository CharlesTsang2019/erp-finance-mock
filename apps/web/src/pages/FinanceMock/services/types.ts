/** 凭证状态（状态机 DRAFT → APPROVED → POSTED → REVERSED） */
export type MockVoucherStatus = 'DRAFT' | 'APPROVED' | 'POSTED' | 'REVERSED';

/** 会计科目（种子驱动；id 即科目编码） */
export interface MockSubject {
  id: string;
  /** 科目编码，如 1001 */
  code: string;
  /** 科目名称，如 库存现金 */
  name: string;
  /** 级次：1 一级 / 2 二级 */
  level: number;
  /** 上级科目编码（二级科目才有） */
  parentCode?: string;
}

/** 凭证分录行 */
export interface MockVoucherEntry {
  id: string;
  /** 科目编码 */
  subjectCode: string;
  /** 科目名称（冗余存展示） */
  subjectName: string;
  /** 分录摘要 */
  summary?: string;
  /** 借方金额（两位小数；借贷互斥） */
  debit: number;
  /** 贷方金额（两位小数；借贷互斥） */
  credit: number;
}

/** 凭证主档 */
export interface MockVoucher {
  id: string;
  /** 凭证号，如 记-0001；红字冲销为 原单号-R */
  voucherNo: string;
  /** 会计期间，如 2026-12 */
  period: string;
  /** 凭证日期，如 2026-12-05 */
  voucherDate: string;
  status: MockVoucherStatus;
  /** 凭证摘要（列表模糊查询用） */
  summary: string;
  entries: MockVoucherEntry[];
  createdAt: string;
  updatedAt: string;
}

/** 新建/编辑凭证入参（id 有值为编辑，仅 DRAFT 可改） */
export interface VoucherInput {
  id?: string;
  period: string;
  voucherDate: string;
  summary: string;
  entries: MockVoucherEntry[];
}

/** 信封形状（res.code === 200 为成功；后续可平替真 HTTP service） */
export interface ApiRes<T> {
  code: number;
  message: string;
  data: T;
}

/** 凭证列表过滤条件 */
export interface VoucherFilter {
  /** 会计期间，如 2026-12 */
  period?: string;
  status?: MockVoucherStatus;
  /** 摘要模糊 */
  keyword?: string;
}
