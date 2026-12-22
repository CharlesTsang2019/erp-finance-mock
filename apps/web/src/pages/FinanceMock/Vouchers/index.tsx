import { DownloadOutlined, PlusOutlined } from '@ant-design/icons';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { App, Button, Card, DatePicker, Form, Input, Popconfirm, Select, Space } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import React, { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PERIOD, VOUCHER_STATUS_LABELS, VOUCHER_STATUS_OPTIONS } from '../constants';
import {
  auditVoucher,
  deleteVoucher,
  listVouchers,
  postVoucher,
  reverseVoucher,
} from '../services/voucherApi';
import type { MockVoucher, MockVoucherStatus, VoucherFilter } from '../services/types';
import { downloadExcelWorkbook } from '@/utils/excelExport';
import DemoWatermark from '../components/DemoWatermark';
import VoucherFormModal, { VoucherFormMode } from './VoucherFormModal';
import { creditTotal, debitTotal, voucherListColumns } from './voucherColumns';

interface SearchFormValues {
  period?: Dayjs | null;
  status?: MockVoucherStatus;
  keyword?: string;
}

/**
 * 凭证管理列表（列表页范式照抄 PaymentReceived）：
 * 查询表单 Card＋ProTable（search=false、全列 width、scroll x max-content）；
 * 行操作按状态显隐：DRAFT＝编辑/审核/删除；APPROVED＝过账；POSTED＝红冲/查看；REVERSED＝查看。
 */
const VouchersPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const [rows, setRows] = useState<MockVoucher[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<VoucherFilter>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<VoucherFormMode>('create');
  const [target, setTarget] = useState<MockVoucher | undefined>(undefined);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listVouchers(appliedFilter);
      if (res.code === 200) {
        setRows(res.data);
      } else {
        message.error(res.message || '加载凭证列表失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const openCreate = () => {
    setTarget(undefined);
    setModalMode('create');
    setModalOpen(true);
  };

  const openEdit = (row: MockVoucher) => {
    setTarget(row);
    setModalMode('edit');
    setModalOpen(true);
  };

  const openView = (row: MockVoucher) => {
    setTarget(row);
    setModalMode('view');
    setModalOpen(true);
  };

  const handleAudit = async (row: MockVoucher) => {
    const res = await auditVoucher(row.id);
    if (res.code === 200) {
      message.success(`凭证 ${row.voucherNo} 已审核`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handlePost = async (row: MockVoucher) => {
    const res = await postVoucher(row.id);
    if (res.code === 200) {
      message.success(`凭证 ${row.voucherNo} 已过账`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleReverse = async (row: MockVoucher) => {
    const res = await reverseVoucher(row.id);
    if (res.code === 200) {
      message.success(`凭证 ${row.voucherNo} 已红冲，并生成红字冲销凭证 ${row.voucherNo}-R`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleDelete = async (row: MockVoucher) => {
    const res = await deleteVoucher(row.id);
    if (res.code === 200) {
      message.success(`凭证 ${row.voucherNo} 已删除`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleSearch = () => {
    const values = searchForm.getFieldsValue();
    setAppliedFilter({
      period: values.period ? dayjs(values.period).format('YYYY-MM') : undefined,
      status: values.status,
      keyword: values.keyword?.trim() || undefined,
    });
  };

  const handleReset = () => {
    searchForm.resetFields();
    setAppliedFilter({});
  };

  const handleExport = () => {
    downloadExcelWorkbook({
      fileName: `凭证管理_${dayjs().format('YYYYMMDD_HHmmss')}`,
      sheets: [
        {
          name: '凭证',
          columns: [
            { key: 'voucherNo', title: '凭证号', type: 'text' },
            { key: 'period', title: '期间', type: 'text' },
            { key: 'voucherDate', title: '凭证日期', type: 'text' },
            { key: 'statusLabel', title: '状态' },
            { key: 'summary', title: '摘要' },
            { key: 'debitTotal', title: '借方合计', type: 'amount' },
            { key: 'creditTotal', title: '贷方合计', type: 'amount' },
            { key: 'createdAt', title: '创建时间', type: 'text' },
          ],
          rows: rows.map((r) => ({
            voucherNo: r.voucherNo,
            period: r.period,
            voucherDate: r.voucherDate,
            statusLabel: VOUCHER_STATUS_LABELS[r.status],
            summary: r.summary,
            debitTotal: debitTotal(r),
            creditTotal: creditTotal(r),
            createdAt: r.createdAt,
          })),
        },
      ],
    });
  };

  // 操作列（页面内组装，按状态显隐）
  const actionColumn = {
    title: '操作',
    valueType: 'option' as const,
    width: 200,
    fixed: 'right' as const,
    render: (_: unknown, record: MockVoucher) => {
      const doms: React.ReactNode[] = [];
      if (record.status === 'DRAFT') {
        doms.push(
          <a key="edit" onClick={() => openEdit(record)}>
            编辑
          </a>,
        );
        doms.push(
          <Popconfirm
            key="audit"
            title={`确认审核凭证 ${record.voucherNo}？`}
            onConfirm={() => handleAudit(record)}
          >
            <a>审核</a>
          </Popconfirm>,
        );
        doms.push(
          <Popconfirm
            key="delete"
            title={`确认删除凭证 ${record.voucherNo}？`}
            onConfirm={() => handleDelete(record)}
          >
            <a style={{ color: 'red' }}>删除</a>
          </Popconfirm>,
        );
      }
      if (record.status === 'APPROVED') {
        doms.push(
          <Popconfirm
            key="post"
            title={`确认过账凭证 ${record.voucherNo}？过账后需红冲才能撤销`}
            onConfirm={() => handlePost(record)}
          >
            <a>过账</a>
          </Popconfirm>,
        );
      }
      if (record.status === 'POSTED') {
        doms.push(
          <Popconfirm
            key="reverse"
            title={`确认红冲凭证 ${record.voucherNo}？将生成红字冲销凭证`}
            onConfirm={() => handleReverse(record)}
          >
            <a style={{ color: 'red' }}>红冲</a>
          </Popconfirm>,
        );
      }
      doms.push(
        <a key="view" onClick={() => openView(record)}>
          查看
        </a>,
      );
      return doms;
    },
  };

  return (
    <PageContainer header={{ title: '凭证管理' }}>
      <DemoWatermark>
        <Card style={{ marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={handleSearch}>
            <Form.Item name="period" label="期间" initialValue={dayjs(`${DEFAULT_PERIOD}-01`)}>
              <DatePicker
                picker="month"
                placeholder="请选择期间"
                style={{ width: 140 }}
                allowClear
              />
            </Form.Item>
            <Form.Item name="status" label="状态">
              <Select
                placeholder="请选择状态"
                style={{ width: 130 }}
                allowClear
                options={VOUCHER_STATUS_OPTIONS}
              />
            </Form.Item>
            <Form.Item name="keyword" label="摘要">
              <Input placeholder="摘要模糊查询" style={{ width: 180 }} allowClear />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit">
                  查询
                </Button>
                <Button onClick={handleReset}>重置</Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
        <Card styles={{ body: { paddingTop: 8 } }}>
          <ProTable<MockVoucher>
            rowKey="id"
            headerTitle="凭证列表"
            search={false}
            options={false}
            loading={loading}
            dataSource={rows}
            columns={[...voucherListColumns, actionColumn]}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 10, showSizeChanger: false }}
            toolBarRender={() => [
              <Button key="new" type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                新建凭证
              </Button>,
              <Button key="export" icon={<DownloadOutlined />} onClick={handleExport}>
                导出 Excel
              </Button>,
            ]}
          />
        </Card>
        <VoucherFormModal
          open={modalOpen}
          mode={modalMode}
          voucher={target}
          onClose={() => setModalOpen(false)}
          onSuccess={loadRows}
        />
      </DemoWatermark>
    </PageContainer>
  );
};

export default VouchersPage;
