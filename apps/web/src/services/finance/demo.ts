// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** 导出演示数据快照 GET /api/finance/demo/export */
export async function exportDemoData(options?: { [key: string]: any }) {
  return request<FinanceAPI.DemoSnapshotResult>('/api/finance/demo/export', {
    method: 'GET',
    ...(options || {}),
  });
}

/** 导入演示数据快照 POST /api/finance/demo/import */
export async function importDemoData(
  body: FinanceAPI.DemoImportInput,
  options?: { [key: string]: any },
) {
  return request<FinanceAPI.BooleanResult>('/api/finance/demo/import', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  });
}

/** 重置演示数据 POST /api/finance/demo/reset */
export async function resetDemoData(options?: { [key: string]: any }) {
  return request<FinanceAPI.BooleanResult>('/api/finance/demo/reset', {
    method: 'POST',
    ...(options || {}),
  });
}
