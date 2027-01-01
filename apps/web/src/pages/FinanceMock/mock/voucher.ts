import {
  auditVoucher,
  createVoucher,
  deleteVoucher,
  getVoucher,
  listVouchers,
  postVoucher,
  reverseVoucher,
  unauditVoucher,
  updateVoucher,
} from '../mock-data/voucher/repository';
import { int, reply, str, type MockRouteTable } from '../mock-data/shared/http';
import type { MockVoucherStatus, VoucherInput } from '../mock-data/types';

/** 凭证域处理器：只做参数解析→调仓库→组装信封；HTTP 恒 200 */
const routes: MockRouteTable = {
  'GET /api/finance/vouchers': (req, res) =>
    reply(res, () =>
      listVouchers({
        page: int(req.query, 'page', 1),
        size: int(req.query, 'size', 20, 200),
        period: str(req.query, 'period'),
        status: str(req.query, 'status') as MockVoucherStatus | undefined,
        keyword: str(req.query, 'keyword'),
        sourceType: str(req.query, 'sourceType'),
        sourceId: str(req.query, 'sourceId'),
      }),
    ),
  'POST /api/finance/vouchers': (req, res) =>
    reply(res, () => createVoucher(req.body as VoucherInput), 201),
  'GET /api/finance/vouchers/:id': (req, res) => reply(res, () => getVoucher(req.params.id)),
  'PUT /api/finance/vouchers/:id': (req, res) =>
    reply(res, () => updateVoucher(req.params.id, req.body as VoucherInput)),
  'DELETE /api/finance/vouchers/:id': (req, res) => reply(res, () => deleteVoucher(req.params.id)),
  'POST /api/finance/vouchers/:id/audit': (req, res) =>
    reply(res, () => auditVoucher(req.params.id)),
  'POST /api/finance/vouchers/:id/unaudit': (req, res) =>
    reply(res, () => unauditVoucher(req.params.id)),
  'POST /api/finance/vouchers/:id/post': (req, res) => reply(res, () => postVoucher(req.params.id)),
  'POST /api/finance/vouchers/:id/reverse': (req, res) =>
    reply(res, () => reverseVoucher(req.params.id)),
};

export default routes;
