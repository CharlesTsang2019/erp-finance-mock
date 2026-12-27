// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** 凭证列表（分页） GET /api/finance/vouchers */
export async function listVouchers(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.listVouchersParams,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.VoucherPageResult>('/api/finance/vouchers', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 新建凭证（保存为草稿） POST /api/finance/vouchers */
export async function createVoucher(
  body: FinanceAPI.VoucherInput,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.VoucherResult>('/api/finance/vouchers', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 凭证详情 GET /api/finance/vouchers/${param0} */
export async function getVoucher(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.getVoucherParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.VoucherResult>(`/api/finance/vouchers/${param0}`, {
    method: 'GET',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 整体更新草稿凭证 PUT /api/finance/vouchers/${param0} */
export async function updateVoucher(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.updateVoucherParams,
  body: FinanceAPI.VoucherInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.VoucherResult>(`/api/finance/vouchers/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 删除草稿凭证 DELETE /api/finance/vouchers/${param0} */
export async function deleteVoucher(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.deleteVoucherParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.BooleanResult>(`/api/finance/vouchers/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 审核凭证 POST /api/finance/vouchers/${param0}/audit */
export async function auditVoucher(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.auditVoucherParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.VoucherResult>(`/api/finance/vouchers/${param0}/audit`, {
    method: 'POST',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 过账凭证 POST /api/finance/vouchers/${param0}/post */
export async function postVoucher(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.postVoucherParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.VoucherResult>(`/api/finance/vouchers/${param0}/post`, {
    method: 'POST',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 红冲凭证 POST /api/finance/vouchers/${param0}/reverse */
export async function reverseVoucher(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.reverseVoucherParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.VoucherResult>(`/api/finance/vouchers/${param0}/reverse`, {
    method: 'POST',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 弃审凭证（退回草稿） POST /api/finance/vouchers/${param0}/unaudit */
export async function unauditVoucher(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.unauditVoucherParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.VoucherResult>(`/api/finance/vouchers/${param0}/unaudit`, {
    method: 'POST',
    params: { ...queryParams },
    ...(options || {}),
  });
}
