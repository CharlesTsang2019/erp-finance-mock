import {
  createAuxItem,
  deleteAuxItem,
  listAuxItems,
  toggleAuxItem,
  updateAuxItem,
} from '../mock-data/settings/auxItem';
import { getBook, updateBook } from '../mock-data/settings/book';
import {
  createCashFlowItem,
  deleteCashFlowItem,
  listCashFlowItems,
  updateCashFlowItem,
} from '../mock-data/settings/cashFlowItem';
import {
  createPartnerMapping,
  deletePartnerMapping,
  listPartnerMappings,
  togglePartnerMapping,
  updatePartnerMapping,
} from '../mock-data/settings/partnerMapping';
import {
  createPaymentAccount,
  deletePaymentAccount,
  listPaymentAccounts,
  togglePaymentAccount,
  updatePaymentAccount,
} from '../mock-data/settings/payAccount';
import { enablePeriod, listPeriods } from '../mock-data/settings/period';
import {
  createSubject,
  deleteSubject,
  listSubjects,
  sealSubject,
  updateSubject,
} from '../mock-data/settings/subject';
import {
  createVoucherTemplate,
  deleteVoucherTemplate,
  listVoucherTemplates,
  updateVoucherTemplate,
} from '../mock-data/settings/voucherTemplate';
import { bool, int, reply, str, type MockRouteTable } from '../mock-data/shared/http';
import type {
  AuxItemInput,
  BookInput,
  CashFlowItemInput,
  EnabledInput,
  MockAuxDimension,
  MockCashFlowCategory,
  MockDocType,
  MockPayAccountType,
  MockSubjectCategory,
  PartnerMappingInput,
  PayAccountInput,
  SealSubjectInput,
  SubjectInput,
  VoucherTemplateInput,
} from '../mock-data/types';

/** 设置域处理器：只做参数解析→调仓库→组装信封；HTTP 恒 200（键与契约端点一一对应） */
const routes: MockRouteTable = {
  // ---- 账套参数 ----
  'GET /api/finance/book': (req, res) => reply(res, () => getBook()),
  'PUT /api/finance/book': (req, res) => reply(res, () => updateBook(req.body as BookInput)),

  // ---- 会计期间 ----
  'GET /api/finance/periods': (req, res) =>
    reply(res, () =>
      listPeriods({
        page: int(req.query, 'page', 1),
        size: int(req.query, 'size', 20, 200),
      }),
    ),
  'POST /api/finance/periods/:id/enable': (req, res) =>
    reply(res, () => enablePeriod(req.params.id)),

  // ---- 会计科目 ----
  'GET /api/finance/subjects': (req, res) =>
    reply(res, () =>
      listSubjects({
        page: int(req.query, 'page', 1),
        size: int(req.query, 'size', 20, 200),
        keyword: str(req.query, 'keyword'),
        category: str(req.query, 'category') as MockSubjectCategory | undefined,
        sealed: bool(req.query, 'sealed'),
      }),
    ),
  'POST /api/finance/subjects': (req, res) =>
    reply(res, () => createSubject(req.body as SubjectInput), 201),
  'PUT /api/finance/subjects/:code': (req, res) =>
    reply(res, () => updateSubject(req.params.code, req.body as SubjectInput)),
  'DELETE /api/finance/subjects/:code': (req, res) =>
    reply(res, () => deleteSubject(req.params.code)),
  'PUT /api/finance/subjects/:code/seal': (req, res) =>
    reply(res, () => sealSubject(req.params.code, (req.body as SealSubjectInput).sealed)),

  // ---- 辅助核算档案 ----
  'GET /api/finance/aux-dims': (req, res) =>
    reply(res, () =>
      listAuxItems({
        page: int(req.query, 'page', 1),
        size: int(req.query, 'size', 20, 200),
        dimension: str(req.query, 'dimension') as MockAuxDimension | undefined,
        keyword: str(req.query, 'keyword'),
      }),
    ),
  'POST /api/finance/aux-dims': (req, res) =>
    reply(res, () => createAuxItem(req.body as AuxItemInput), 201),
  'PUT /api/finance/aux-dims/:id': (req, res) =>
    reply(res, () => updateAuxItem(req.params.id, req.body as AuxItemInput)),
  'PUT /api/finance/aux-dims/:id/enabled': (req, res) =>
    reply(res, () => toggleAuxItem(req.params.id, (req.body as EnabledInput).enabled)),
  'DELETE /api/finance/aux-dims/:id': (req, res) => reply(res, () => deleteAuxItem(req.params.id)),

  // ---- 往来单位对照 ----
  'GET /api/finance/partner-mappings': (req, res) =>
    reply(res, () =>
      listPartnerMappings({
        page: int(req.query, 'page', 1),
        size: int(req.query, 'size', 20, 200),
        keyword: str(req.query, 'keyword'),
      }),
    ),
  'POST /api/finance/partner-mappings': (req, res) =>
    reply(res, () => createPartnerMapping(req.body as PartnerMappingInput), 201),
  'PUT /api/finance/partner-mappings/:id': (req, res) =>
    reply(res, () => updatePartnerMapping(req.params.id, req.body as PartnerMappingInput)),
  'PUT /api/finance/partner-mappings/:id/enabled': (req, res) =>
    reply(res, () => togglePartnerMapping(req.params.id, (req.body as EnabledInput).enabled)),
  'DELETE /api/finance/partner-mappings/:id': (req, res) =>
    reply(res, () => deletePartnerMapping(req.params.id)),

  // ---- 付款方式与银行账户 ----
  'GET /api/finance/payment-accounts': (req, res) =>
    reply(res, () =>
      listPaymentAccounts({
        page: int(req.query, 'page', 1),
        size: int(req.query, 'size', 20, 200),
        type: str(req.query, 'type') as MockPayAccountType | undefined,
        keyword: str(req.query, 'keyword'),
      }),
    ),
  'POST /api/finance/payment-accounts': (req, res) =>
    reply(res, () => createPaymentAccount(req.body as PayAccountInput), 201),
  'PUT /api/finance/payment-accounts/:id': (req, res) =>
    reply(res, () => updatePaymentAccount(req.params.id, req.body as PayAccountInput)),
  'PUT /api/finance/payment-accounts/:id/enabled': (req, res) =>
    reply(res, () => togglePaymentAccount(req.params.id, (req.body as EnabledInput).enabled)),
  'DELETE /api/finance/payment-accounts/:id': (req, res) =>
    reply(res, () => deletePaymentAccount(req.params.id)),

  // ---- 现金流量项目 ----
  'GET /api/finance/cash-flow-items': (req, res) =>
    reply(res, () =>
      listCashFlowItems({
        page: int(req.query, 'page', 1),
        size: int(req.query, 'size', 20, 200),
        category: str(req.query, 'category') as MockCashFlowCategory | undefined,
        keyword: str(req.query, 'keyword'),
      }),
    ),
  'POST /api/finance/cash-flow-items': (req, res) =>
    reply(res, () => createCashFlowItem(req.body as CashFlowItemInput), 201),
  'PUT /api/finance/cash-flow-items/:id': (req, res) =>
    reply(res, () => updateCashFlowItem(req.params.id, req.body as CashFlowItemInput)),
  'DELETE /api/finance/cash-flow-items/:id': (req, res) =>
    reply(res, () => deleteCashFlowItem(req.params.id)),

  // ---- 凭证模板 ----
  'GET /api/finance/voucher-templates': (req, res) =>
    reply(res, () =>
      listVoucherTemplates({
        page: int(req.query, 'page', 1),
        size: int(req.query, 'size', 20, 200),
        keyword: str(req.query, 'keyword'),
        applicableType: str(req.query, 'applicableType') as MockDocType | undefined,
      }),
    ),
  'POST /api/finance/voucher-templates': (req, res) =>
    reply(res, () => createVoucherTemplate(req.body as VoucherTemplateInput), 201),
  'PUT /api/finance/voucher-templates/:id': (req, res) =>
    reply(res, () => updateVoucherTemplate(req.params.id, req.body as VoucherTemplateInput)),
  'DELETE /api/finance/voucher-templates/:id': (req, res) =>
    reply(res, () => deleteVoucherTemplate(req.params.id)),
};

export default routes;
