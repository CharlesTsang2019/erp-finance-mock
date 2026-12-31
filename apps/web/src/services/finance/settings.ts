// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** 辅助核算档案列表（分页） GET /api/finance/aux-dims */
export async function listAuxItems(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.listAuxItemsParams,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.AuxItemPageResult>('/api/finance/aux-dims', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 新增辅助核算档案 POST /api/finance/aux-dims */
export async function createAuxItem(
  body: FinanceAPI.AuxItemInput,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.AuxItemResult>('/api/finance/aux-dims', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 编辑辅助核算档案 PUT /api/finance/aux-dims/${param0} */
export async function updateAuxItem(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.updateAuxItemParams,
  body: FinanceAPI.AuxItemInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.AuxItemResult>(`/api/finance/aux-dims/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 删除辅助核算档案 DELETE /api/finance/aux-dims/${param0} */
export async function deleteAuxItem(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.deleteAuxItemParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.BooleanResult>(`/api/finance/aux-dims/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 启用／停用辅助核算档案 PUT /api/finance/aux-dims/${param0}/enabled */
export async function toggleAuxItem(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.toggleAuxItemParams,
  body: FinanceAPI.EnabledInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.AuxItemResult>(`/api/finance/aux-dims/${param0}/enabled`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 账套参数详情 GET /api/finance/book */
export async function getBook(options?: { [key: string]: any }) {
  return request<FinanceAPI.BookResult>('/api/finance/book', {
    method: 'GET',
    ...(options || {}),
  });
}

/** 更新账套参数 PUT /api/finance/book */
export async function updateBook(body: FinanceAPI.BookInput, options?: { [key: string]: any }) {
  return request<FinanceAPI.BookResult>('/api/finance/book', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 现金流量项目列表（分页） GET /api/finance/cash-flow-items */
export async function listCashFlowItems(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.listCashFlowItemsParams,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.CashFlowItemPageResult>('/api/finance/cash-flow-items', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 新增现金流量项目 POST /api/finance/cash-flow-items */
export async function createCashFlowItem(
  body: FinanceAPI.CashFlowItemInput,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.CashFlowItemResult>('/api/finance/cash-flow-items', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 编辑现金流量项目 PUT /api/finance/cash-flow-items/${param0} */
export async function updateCashFlowItem(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.updateCashFlowItemParams,
  body: FinanceAPI.CashFlowItemInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.CashFlowItemResult>(`/api/finance/cash-flow-items/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 删除现金流量项目 DELETE /api/finance/cash-flow-items/${param0} */
export async function deleteCashFlowItem(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.deleteCashFlowItemParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.BooleanResult>(`/api/finance/cash-flow-items/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 往来单位对照列表（分页） GET /api/finance/partner-mappings */
export async function listPartnerMappings(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.listPartnerMappingsParams,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.PartnerMappingPageResult>('/api/finance/partner-mappings', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 新增往来单位对照 POST /api/finance/partner-mappings */
export async function createPartnerMapping(
  body: FinanceAPI.PartnerMappingInput,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.PartnerMappingResult>('/api/finance/partner-mappings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 编辑往来单位对照 PUT /api/finance/partner-mappings/${param0} */
export async function updatePartnerMapping(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.updatePartnerMappingParams,
  body: FinanceAPI.PartnerMappingInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.PartnerMappingResult>(`/api/finance/partner-mappings/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 删除往来单位对照 DELETE /api/finance/partner-mappings/${param0} */
export async function deletePartnerMapping(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.deletePartnerMappingParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.BooleanResult>(`/api/finance/partner-mappings/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 启用／停用往来单位对照 PUT /api/finance/partner-mappings/${param0}/enabled */
export async function togglePartnerMapping(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.togglePartnerMappingParams,
  body: FinanceAPI.EnabledInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.PartnerMappingResult>(
    `/api/finance/partner-mappings/${param0}/enabled`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      params: { ...queryParams },
      data: body,
      ...(options || {}),
    },
  );
}

/** 付款方式与银行账户列表（分页） GET /api/finance/payment-accounts */
export async function listPaymentAccounts(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.listPaymentAccountsParams,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.PaymentAccountPageResult>('/api/finance/payment-accounts', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 新增付款方式与银行账户 POST /api/finance/payment-accounts */
export async function createPaymentAccount(
  body: FinanceAPI.PaymentAccountInput,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.PaymentAccountResult>('/api/finance/payment-accounts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 编辑付款方式与银行账户 PUT /api/finance/payment-accounts/${param0} */
export async function updatePaymentAccount(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.updatePaymentAccountParams,
  body: FinanceAPI.PaymentAccountInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.PaymentAccountResult>(`/api/finance/payment-accounts/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 删除付款方式与银行账户 DELETE /api/finance/payment-accounts/${param0} */
export async function deletePaymentAccount(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.deletePaymentAccountParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.BooleanResult>(`/api/finance/payment-accounts/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 启用／停用付款方式与银行账户 PUT /api/finance/payment-accounts/${param0}/enabled */
export async function togglePaymentAccount(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.togglePaymentAccountParams,
  body: FinanceAPI.EnabledInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.PaymentAccountResult>(
    `/api/finance/payment-accounts/${param0}/enabled`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      params: { ...queryParams },
      data: body,
      ...(options || {}),
    },
  );
}

/** 会计期间列表（分页） GET /api/finance/periods */
export async function listPeriods(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.listPeriodsParams,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.PeriodPageResult>('/api/finance/periods', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 启用会计期间 POST /api/finance/periods/${param0}/enable */
export async function enablePeriod(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.enablePeriodParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.PeriodResult>(`/api/finance/periods/${param0}/enable`, {
    method: 'POST',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 会计科目列表（分页） GET /api/finance/subjects */
export async function listSubjects(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.listSubjectsParams,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.SubjectPageResult>('/api/finance/subjects', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 新增会计科目 POST /api/finance/subjects */
export async function createSubject(
  body: FinanceAPI.SubjectInput,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.SubjectResult>('/api/finance/subjects', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 编辑会计科目 PUT /api/finance/subjects/${param0} */
export async function updateSubject(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.updateSubjectParams,
  body: FinanceAPI.SubjectInput,
  options?: { [key: string]: any },
) {
  const { code: param0, ...queryParams } = params;
  return request<FinanceAPI.SubjectResult>(`/api/finance/subjects/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 删除会计科目 DELETE /api/finance/subjects/${param0} */
export async function deleteSubject(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.deleteSubjectParams,
  options?: { [key: string]: any },
) {
  const { code: param0, ...queryParams } = params;
  return request<FinanceAPI.BooleanResult>(`/api/finance/subjects/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}

/** 封存／取消封存会计科目 PUT /api/finance/subjects/${param0}/seal */
export async function sealSubject(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.sealSubjectParams,
  body: FinanceAPI.SealSubjectInput,
  options?: { [key: string]: any },
) {
  const { code: param0, ...queryParams } = params;
  return request<FinanceAPI.SubjectResult>(`/api/finance/subjects/${param0}/seal`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 凭证模板列表（分页） GET /api/finance/voucher-templates */
export async function listVoucherTemplates(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.listVoucherTemplatesParams,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.VoucherTemplatePageResult>('/api/finance/voucher-templates', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}

/** 新增凭证模板 POST /api/finance/voucher-templates */
export async function createVoucherTemplate(
  body: FinanceAPI.VoucherTemplateInput,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.VoucherTemplateResult>('/api/finance/voucher-templates', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 编辑凭证模板 PUT /api/finance/voucher-templates/${param0} */
export async function updateVoucherTemplate(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.updateVoucherTemplateParams,
  body: FinanceAPI.VoucherTemplateInput,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.VoucherTemplateResult>(`/api/finance/voucher-templates/${param0}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...queryParams },
    data: body,
    ...(options || {}),
  });
}

/** 删除凭证模板 DELETE /api/finance/voucher-templates/${param0} */
export async function deleteVoucherTemplate(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: FinanceAPI.deleteVoucherTemplateParams,
  options?: { [key: string]: any },
) {
  const { id: param0, ...queryParams } = params;
  return request<FinanceAPI.BooleanResult>(`/api/finance/voucher-templates/${param0}`, {
    method: 'DELETE',
    params: { ...queryParams },
    ...(options || {}),
  });
}
