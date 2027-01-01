declare namespace FinanceAPI {
  type auditVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type AuxDimension = 'CUSTOMER' | 'SUPPLIER' | 'DEPARTMENT' | 'EMPLOYEE' | 'PROJECT';

  type AuxItem = {
    /** 档案 ID */
    id: string;
    /** 档案编码 */
    code: string;
    /** 档案名称 */
    name: string;
    dimension: AuxDimension;
    /** 是否启用 */
    enabled: boolean;
  };

  type AuxItemInput = {
    dimension: AuxDimension;
    /** 档案编码 */
    code: string;
    /** 档案名称 */
    name: string;
  };

  type AuxItemPage = {
    /** 当前页辅助核算档案 */
    list: AuxItem[];
    /** 总条数 */
    total: number;
    /** 总页数 */
    pages: number;
    /** 当前页码，从 1 起 */
    page: number;
    /** 每页条数 */
    size: number;
  };

  type AuxItemPageResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: AuxItemPage;
  };

  type AuxItemResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: AuxItem;
  };

  type Book = {
    /** 账套 ID */
    id: string;
    /** 账套编码 */
    code: string;
    /** 账套名称 */
    name: string;
    /** 会计准则 */
    standard: string;
    /** 当前启用期间，如 2026-12 */
    enabledPeriod: string;
    /** 科目级次规则，如 4-2-2-2 */
    subjectLevelPattern: string;
    /** 凭证号模式 */
    voucherNoMode: string;
    /** 审核后自动过账 */
    autoPostAfterAudit: boolean;
    /** 制单与审核是否分离 */
    makerAuditorSeparate: boolean;
    /** 凭证是否必填现金流量项目 */
    cashFlowRequired: boolean;
    /** 账表是否包含未过账凭证 */
    ledgerIncludeUnposted: boolean;
    /** 期末关闭前是否要求全部过账 */
    postAllBeforeClose: boolean;
    /** 负数余额是否重分类 */
    negativeReclass: boolean;
    /** 更新时间，YYYY-MM-DD HH:mm:ss */
    updatedAt: string;
  };

  type BookInput = {
    /** 账套名称 */
    name?: string;
    /** 会计准则 */
    standard?: string;
    /** 当前启用期间，如 2026-12 */
    enabledPeriod?: string;
    /** 科目级次规则，如 4-2-2-2 */
    subjectLevelPattern?: string;
    /** 凭证号模式 */
    voucherNoMode?: string;
    /** 审核后自动过账 */
    autoPostAfterAudit?: boolean;
    /** 账表是否包含未过账凭证 */
    ledgerIncludeUnposted?: boolean;
    /** 期末关闭前是否要求全部过账 */
    postAllBeforeClose?: boolean;
    /** 负数余额是否重分类 */
    negativeReclass?: boolean;
  };

  type BookResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: Book;
  };

  type BooleanResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    /** 处理结果 */
    data: boolean;
  };

  type CashFlowCategory = 'OPERATION' | 'INVESTING' | 'FINANCING';

  type CashFlowItem = {
    /** 项目 ID */
    id: string;
    /** 项目编码 */
    code: string;
    /** 项目名称 */
    name: string;
    category: CashFlowCategory;
  };

  type CashFlowItemInput = {
    /** 项目编码 */
    code: string;
    /** 项目名称 */
    name: string;
    category: CashFlowCategory;
  };

  type CashFlowItemPage = {
    /** 当前页现金流量项目 */
    list: CashFlowItem[];
    /** 总条数 */
    total: number;
    /** 总页数 */
    pages: number;
    /** 当前页码，从 1 起 */
    page: number;
    /** 每页条数 */
    size: number;
  };

  type CashFlowItemPageResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: CashFlowItemPage;
  };

  type CashFlowItemResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: CashFlowItem;
  };

  type deleteAuxItemParams = {
    /** 档案 ID */
    id: string;
  };

  type deleteCashFlowItemParams = {
    /** 项目 ID */
    id: string;
  };

  type deletePartnerMappingParams = {
    /** 对照记录 ID */
    id: string;
  };

  type deletePaymentAccountParams = {
    /** 账户 ID */
    id: string;
  };

  type deleteSubjectParams = {
    /** 科目编码 */
    code: string;
  };

  type deleteVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type deleteVoucherTemplateParams = {
    /** 模板 ID */
    id: string;
  };

  type DemoImportInput = {
    /** 备份文件原文 */
    content: string;
  };

  type DemoSnapshot = true;

  type DemoSnapshotResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: DemoSnapshot;
  };

  type Direction = 'DEBIT' | 'CREDIT';

  type DocType = 'AR' | 'AP' | 'RECEIPT' | 'PAYMENT';

  type EnabledInput = {
    /** 目标启用状态 */
    enabled: boolean;
  };

  type enablePeriodParams = {
    /** 会计期间，如 2027-01 */
    id: string;
  };

  type getVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type listAuxItemsParams = {
    /** 页码，从 1 起；缺省 1 */
    page?: number;
    /** 每页条数；缺省 20 */
    size?: number;
    /** 辅助维度 */
    dimension?: AuxDimension;
    /** 编码或名称模糊匹配 */
    keyword?: string;
  };

  type listCashFlowItemsParams = {
    /** 页码，从 1 起；缺省 1 */
    page?: number;
    /** 每页条数；缺省 20 */
    size?: number;
    /** 现金流量类别 */
    category?: CashFlowCategory;
    /** 编码或名称模糊匹配 */
    keyword?: string;
  };

  type listPartnerMappingsParams = {
    /** 页码，从 1 起；缺省 1 */
    page?: number;
    /** 每页条数；缺省 20 */
    size?: number;
    /** 编码或名称模糊匹配 */
    keyword?: string;
  };

  type listPaymentAccountsParams = {
    /** 页码，从 1 起；缺省 1 */
    page?: number;
    /** 每页条数；缺省 20 */
    size?: number;
    /** 账户类型 */
    type?: PayAccountType;
    /** 编码或名称模糊匹配 */
    keyword?: string;
  };

  type listPeriodsParams = {
    /** 页码，从 1 起；缺省 1 */
    page?: number;
    /** 每页条数；缺省 20 */
    size?: number;
  };

  type listSubjectsParams = {
    /** 页码，从 1 起；缺省 1 */
    page?: number;
    /** 每页条数；缺省 20 */
    size?: number;
    /** 编码或名称模糊匹配 */
    keyword?: string;
    /** 科目类别 */
    category?: SubjectCategory;
    /** 是否封存 */
    sealed?: boolean;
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

  type listVoucherTemplatesParams = {
    /** 页码，从 1 起；缺省 1 */
    page?: number;
    /** 每页条数；缺省 20 */
    size?: number;
    /** 编码或名称模糊匹配 */
    keyword?: string;
    /** 适用单据类型 */
    applicableType?: DocType;
  };

  type PartnerDimension = 'CUSTOMER' | 'SUPPLIER';

  type PartnerMapping = {
    /** 对照记录 ID */
    id: string;
    /** 往来单位编码 */
    partnerCode: string;
    /** 往来单位名称 */
    partnerName: string;
    /** 关联的辅助核算档案 ID */
    dimItemId: string;
    dimension: PartnerDimension;
    /** 是否启用 */
    enabled: boolean;
  };

  type PartnerMappingInput = {
    /** 往来单位编码 */
    partnerCode: string;
    /** 往来单位名称 */
    partnerName: string;
    /** 关联的辅助核算档案 ID */
    dimItemId: string;
    dimension: PartnerDimension;
  };

  type PartnerMappingPage = {
    /** 当前页往来单位对照 */
    list: PartnerMapping[];
    /** 总条数 */
    total: number;
    /** 总页数 */
    pages: number;
    /** 当前页码，从 1 起 */
    page: number;
    /** 每页条数 */
    size: number;
  };

  type PartnerMappingPageResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: PartnerMappingPage;
  };

  type PartnerMappingResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: PartnerMapping;
  };

  type PayAccountType = 'CASH' | 'BANK' | 'ACCEPTANCE';

  type PaymentAccount = {
    /** 账户 ID */
    id: string;
    /** 账户名称 */
    name: string;
    /** 币种 */
    currency: string;
    type: PayAccountType;
    /** 账号；现金类可空 */
    accountNo?: string;
    /** 对应科目编码；可空 */
    subjectCode?: string;
    /** 是否启用 */
    enabled: boolean;
  };

  type PaymentAccountInput = {
    type: PayAccountType;
    /** 账户名称 */
    name: string;
    /** 币种 */
    currency: string;
    /** 账号；现金类可空 */
    accountNo?: string;
    /** 对应科目编码；可空 */
    subjectCode?: string;
  };

  type PaymentAccountPage = {
    /** 当前页付款方式与银行账户 */
    list: PaymentAccount[];
    /** 总条数 */
    total: number;
    /** 总页数 */
    pages: number;
    /** 当前页码，从 1 起 */
    page: number;
    /** 每页条数 */
    size: number;
  };

  type PaymentAccountPageResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: PaymentAccountPage;
  };

  type PaymentAccountResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: PaymentAccount;
  };

  type Period = {
    /** 会计期间，如 2026-12 */
    id: string;
    /** 期间年月，如 2026-12 */
    yearMonth: string;
    status: PeriodStatus;
  };

  type PeriodPage = {
    /** 当前页会计期间 */
    list: Period[];
    /** 总条数 */
    total: number;
    /** 总页数 */
    pages: number;
    /** 当前页码，从 1 起 */
    page: number;
    /** 每页条数 */
    size: number;
  };

  type PeriodPageResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: PeriodPage;
  };

  type PeriodResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: Period;
  };

  type PeriodStatus = 'NOT_STARTED' | 'ENABLED' | 'CLOSED';

  type postVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type reverseVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type SealSubjectInput = {
    /** 目标封存状态 */
    sealed: boolean;
  };

  type sealSubjectParams = {
    /** 科目编码 */
    code: string;
  };

  type Subject = {
    /** 科目 ID */
    id: string;
    /** 科目编码 */
    code: string;
    /** 科目名称 */
    name: string;
    /** 科目级次，从 1 起 */
    level: number;
    /** 上级科目编码；一级科目为空 */
    parentCode?: string;
    category: SubjectCategory;
    direction: Direction;
    /** 是否现金等价物科目 */
    isCash: boolean;
    /** 是否损益类科目 */
    isProfitLoss: boolean;
    /** 是否封存 */
    sealed: boolean;
    /** 启用的辅助核算维度 */
    auxDimensions: AuxDimension[];
  };

  type SubjectCategory = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'COST' | 'PROFIT_LOSS';

  type SubjectInput = {
    /** 科目编码 */
    code: string;
    /** 科目名称 */
    name: string;
    category: SubjectCategory;
    direction: Direction;
    /** 是否现金等价物科目 */
    isCash: boolean;
    /** 是否损益类科目 */
    isProfitLoss: boolean;
    /** 启用的辅助核算维度 */
    auxDimensions: AuxDimension[];
  };

  type SubjectPage = {
    /** 当前页会计科目 */
    list: Subject[];
    /** 总条数 */
    total: number;
    /** 总页数 */
    pages: number;
    /** 当前页码，从 1 起 */
    page: number;
    /** 每页条数 */
    size: number;
  };

  type SubjectPageResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: SubjectPage;
  };

  type SubjectResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: Subject;
  };

  type TemplateEntry = {
    /** 分录行 ID */
    id: string;
    /** 科目编码 */
    subjectCode: string;
    /** 科目名称（冗余存展示） */
    subjectName: string;
    /** 金额表达式（演示用固定写法） */
    amountExpr: string;
    direction: Direction;
    /** 样例金额（试算展示用，两位小数） */
    demoAmount: number;
    auxDimension?: AuxDimension;
    /** 摘要表达式；可空 */
    summaryExpr?: string;
  };

  type TemplateEntryInput = {
    /** 分录行 ID（缺省由服务端发号） */
    id?: string;
    /** 科目编码 */
    subjectCode: string;
    /** 科目名称（冗余存展示） */
    subjectName?: string;
    /** 金额表达式（演示用固定写法） */
    amountExpr: string;
    direction: Direction;
    /** 样例金额（试算展示用，两位小数） */
    demoAmount: number;
    auxDimension?: AuxDimension;
    /** 摘要表达式；可空 */
    summaryExpr?: string;
  };

  type toggleAuxItemParams = {
    /** 档案 ID */
    id: string;
  };

  type togglePartnerMappingParams = {
    /** 对照记录 ID */
    id: string;
  };

  type togglePaymentAccountParams = {
    /** 账户 ID */
    id: string;
  };

  type unauditVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type updateAuxItemParams = {
    /** 档案 ID */
    id: string;
  };

  type updateCashFlowItemParams = {
    /** 项目 ID */
    id: string;
  };

  type updatePartnerMappingParams = {
    /** 对照记录 ID */
    id: string;
  };

  type updatePaymentAccountParams = {
    /** 账户 ID */
    id: string;
  };

  type updateSubjectParams = {
    /** 科目编码 */
    code: string;
  };

  type updateVoucherParams = {
    /** 凭证 ID */
    id: string;
  };

  type updateVoucherTemplateParams = {
    /** 模板 ID */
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

  type VoucherTemplate = {
    /** 模板 ID */
    id: string;
    /** 模板编码 */
    code: string;
    /** 模板名称 */
    name: string;
    /** 适用单据类型 */
    applicableTypes: DocType[];
    /** 模板分录 */
    entries: TemplateEntry[];
    /** 创建时间，YYYY-MM-DD HH:mm:ss */
    createdAt: string;
    /** 更新时间，YYYY-MM-DD HH:mm:ss */
    updatedAt: string;
  };

  type VoucherTemplateInput = {
    /** 模板编码 */
    code: string;
    /** 模板名称 */
    name: string;
    /** 适用单据类型 */
    applicableTypes: DocType[];
    /** 模板分录 */
    entries: TemplateEntryInput[];
  };

  type VoucherTemplatePage = {
    /** 当前页凭证模板 */
    list: VoucherTemplate[];
    /** 总条数 */
    total: number;
    /** 总页数 */
    pages: number;
    /** 当前页码，从 1 起 */
    page: number;
    /** 每页条数 */
    size: number;
  };

  type VoucherTemplatePageResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: VoucherTemplatePage;
  };

  type VoucherTemplateResult = {
    /** 业务码：成功为 200、201（创建成功）或 0；失败为 500 */
    code: number;
    /** 提示信息 */
    message: string;
    data: VoucherTemplate;
  };
}
