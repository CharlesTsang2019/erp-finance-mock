import type { ProColumns } from '@ant-design/pro-components';
import { Tag } from 'antd';
import React from 'react';
import { roundAmount, VOUCHER_STATUS_COLORS, VOUCHER_STATUS_LABELS } from '../constants';
import { SEED_SUBJECTS } from '../constants/seedSubjects';
import { subjectLabel } from '../components/MockSubjectSelect';
import type { MockVoucher, MockVoucherEntry, MockVoucherStatus } from '../services/types';

/** 分录行编辑中间态（行内编辑允许字段为空） */
export interface VoucherEntryDraft {
  id: string | number;
  subjectCode?: string;
  summary?: string;
  debit?: number;
  credit?: number;
}

/** 金额展示：两位小数，0 显示 —（红字负数照实显示） */
export function formatAmount(value?: number): string {
  const n = Number(value ?? 0);
  if (n === 0) return '—';
  return n.toFixed(2);
}

/** 借方合计 */
export function debitTotal(voucher: MockVoucher): number {
  return roundAmount(voucher.entries.reduce((sum, e) => sum + Number(e.debit ?? 0), 0));
}

/** 贷方合计 */
export function creditTotal(voucher: MockVoucher): number {
  return roundAmount(voucher.entries.reduce((sum, e) => sum + Number(e.credit ?? 0), 0));
}

/** 凭证列表列（全列带 width，配 scroll={{ x: 'max-content' }}） */
export const voucherListColumns: ProColumns<MockVoucher>[] = [
  { title: '凭证号', dataIndex: 'voucherNo', width: 110 },
  { title: '期间', dataIndex: 'period', width: 100 },
  { title: '凭证日期', dataIndex: 'voucherDate', width: 110 },
  { title: '摘要', dataIndex: 'summary', width: 200, ellipsis: true },
  {
    title: '状态',
    dataIndex: 'status',
    width: 90,
    render: (_, record) => (
      <Tag color={VOUCHER_STATUS_COLORS[record.status]}>
        {VOUCHER_STATUS_LABELS[record.status as MockVoucherStatus]}
      </Tag>
    ),
  },
  {
    title: '借方合计',
    dataIndex: 'debitTotal',
    width: 120,
    align: 'right',
    render: (_, record) => debitTotal(record).toFixed(2),
  },
  {
    title: '贷方合计',
    dataIndex: 'creditTotal',
    width: 120,
    align: 'right',
    render: (_, record) => creditTotal(record).toFixed(2),
  },
  { title: '创建时间', dataIndex: 'createdAt', width: 150 },
];

/** 凭证分录列（编辑态；含操作列——操作列不可加 editable:false，项目铁律） */
export function buildEntryColumns(): ProColumns<VoucherEntryDraft>[] {
  return [
    {
      title: '分录摘要',
      dataIndex: 'summary',
      width: 180,
      render: (_, record) => record?.summary ?? '—',
      fieldProps: { placeholder: '分录摘要' },
    },
    {
      title: '科目',
      dataIndex: 'subjectCode',
      width: 200,
      valueType: 'select',
      render: (_, record) => subjectLabel(record?.subjectCode) || '—',
      fieldProps: {
        options: SEED_SUBJECTS.map((s) => ({ value: s.code, label: `${s.code} ${s.name}` })),
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择科目',
      },
    },
    {
      title: '借方金额',
      dataIndex: 'debit',
      width: 140,
      align: 'right',
      valueType: 'digit',
      render: (_, record) => formatAmount(record?.debit),
      fieldProps: { precision: 2, min: 0, style: { width: '100%' }, placeholder: '借方金额' },
    },
    {
      title: '贷方金额',
      dataIndex: 'credit',
      width: 140,
      align: 'right',
      valueType: 'digit',
      render: (_, record) => formatAmount(record?.credit),
      fieldProps: { precision: 2, min: 0, style: { width: '100%' }, placeholder: '贷方金额' },
    },
    // 操作列（valueType option）
    { title: '操作', valueType: 'option', width: 60, align: 'center' },
  ];
}

/** 只读分录展示（查看态 ProDescriptions 区下方表格用） */
export function readonlyEntryDataSource(entries: MockVoucherEntry[]): VoucherEntryDraft[] {
  return entries.map((e) => ({ ...e }));
}
