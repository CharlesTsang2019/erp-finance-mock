declare namespace FinanceAPI {
  type auditVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type BooleanResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    /** 处理结果 */
    data: boolean;
  };

  type deleteVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type getVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type listVouchersParams = {
    /** 页码，从 1 起；缺省 1 */
    page?: number;
    /** 每页条数；缺省 20 */
    size?: number;
    /** 会计期间，如 2026-12 */
    period?: string;
    /** 凭证状态 */
    status?: VoucherStatus;
    /** 摘要模糊匹配 */
    keyword?: string;
    /** 来源单据类型（单据反查；随单据生成凭证批次启用） */
    sourceType?: string;
    /** 来源单据 ID（单据反查；随单据生成凭证批次启用） */
    sourceId?: string;
  };

  type postVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type reverseVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type unauditVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type updateVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type Voucher = {
    /** 凭证 ID */
    id: string;
    /** 凭证号，如 记-0001；红字冲销为 原单号-R */
    voucherNo: string;
    /** 会计期间，如 2026-12 */
    period: string;
    /** 凭证日期，如 2026-12-05 */
    voucherDate: string;
    status: VoucherStatus;
    /** 凭证摘要（列表模糊查询用） */
    summary: string;
    /** 凭证分录 */
    entries: VoucherEntry[];
    /** 来源单据类型（单据生成凭证场景；该批次启用前为空） */
    sourceType?: string;
    /** 来源单据 ID（单据生成凭证场景；该批次启用前为空） */
    sourceId?: string;
    /** 红冲凭证指向的原凭证 ID；非红冲凭证为空 */
    reversedFromVoucherId?: string;
    /** 创建时间，YYYY-MM-DD HH:mm:ss */
    createdAt: string;
    /** 更新时间，YYYY-MM-DD HH:mm:ss */
    updatedAt: string;
  };

  type VoucherEntry = {
    /** 分录行 ID */
    id: string;
    /** 科目编码 */
    subjectCode: string;
    /** 科目名称（冗余存展示） */
    subjectName: string;
    /** 分录摘要 */
    summary?: string;
    /** 借方金额（两位小数） */
    debit: number;
    /** 贷方金额（两位小数） */
    credit: number;
  };

  type VoucherEntryInput = {
    /** 分录行 ID（缺省由服务端发号） */
    id?: string;
    /** 科目编码 */
    subjectCode: string;
    /** 科目名称（冗余存展示） */
    subjectName: string;
    /** 分录摘要 */
    summary?: string;
    /** 借方金额（两位小数） */
    debit: number;
    /** 贷方金额（两位小数） */
    credit: number;
  };

  type VoucherInput = {
    /** 会计期间，如 2026-12 */
    period: string;
    /** 凭证日期，如 2026-12-05 */
    voucherDate: string;
    /** 凭证摘要 */
    summary: string;
    /** 凭证分录 */
    entries: VoucherEntryInput[];
  };

  type VoucherPage = {
    /** 当前页凭证 */
    list: Voucher[];
    /** 总条数 */
    total: number;
    /** 总页数 */
    pages: number;
    /** 当前页码，从 1 起 */
    page: number;
    /** 每页条数 */
    size: number;
  };

  type VoucherPageResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: VoucherPage;
  };

  type VoucherResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: Voucher;
  };

  type VoucherStatus = 'DRAFT' | 'APPROVED' | 'POSTED' | 'REVERSED';
}
