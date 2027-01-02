import { DownloadOutlined, PlusOutlined } from '@ant-design/icons';
import type { ActionType } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { App, Button, Card, DatePicker, Form, Input, Select, Space } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_PERIOD, VOUCHER_STATUS_LABELS, VOUCHER_STATUS_OPTIONS } from '../constants';
import { ConfirmActionButton, LinkActionButton } from '../components/listActions';
import DemoWatermark from '../components/DemoWatermark';
import { ActionGuard } from '../shared/actionGuard';
import {
  auditVoucher,
  deleteVoucher,
  listVouchers,
  postVoucher,
  reverseVoucher,
} from '@/services/finance/voucher';
import { listSubjects } from '@/services/finance/settings';
import { downloadExcelWorkbook } from '@/utils/excelExport';
import VoucherFormModal, { VoucherFormMode } from './VoucherFormModal';
import { creditTotal, debitTotal, voucherListColumns } from './voucherColumns';

interface SearchFormValues {
  period?: Dayjs | null;
  status?: FinanceAPI.VoucherStatus;
  keyword?: string;
}

/** 查询条件（分页参数由 ProTable 传入；来源单据反查参数本期不开放） */
type VoucherListFilter = Omit<
  FinanceAPI.listVouchersParams,
  'page' | 'size' | 'sourceType' | 'sourceId'
>;

/**
 * 凭证管理列表（列表页范式照抄 PaymentReceived）：
 * 查询表单 Card＋ProTable（search=false、全列 width、scroll x max-content），服务端分页；
 * 行操作按状态显隐：DRAFT＝编辑/审核/删除；APPROVED＝过账；POSTED＝红冲/查看；REVERSED＝查看。
 * 取数一律走生成 Service：resolve 即成功、失败由拦截器统一提示；行操作经 ActionGuard 防重复提交。
 */
const VouchersPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const actionRef = useRef<ActionType>();
  const guard = useRef(new ActionGuard());
  // 在途动作 key（＝`动作:id`），用于禁用对应行按钮
  const [actingKey, setActingKey] = useState<string>();
  const [subjects, setSubjects] = useState<FinanceAPI.Subject[]>([]);
  const [appliedFilter, setAppliedFilter] = useState<VoucherListFilter>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<VoucherFormMode>('create');
  const [target, setTarget] = useState<FinanceAPI.Voucher | undefined>(undefined);

  // 科目列表取一次，供分录列选项与查看态科目名回填
  useEffect(() => {
    listSubjects({ page: 1, size: 200 })
      .then((res) => setSubjects(res.data.list))
      .catch(() => {
        // 失败已由拦截器统一提示
      });
  }, []);

  const openCreate = () => {
    setTarget(undefined);
    setModalMode('create');
    setModalOpen(true);
  };

  const openEdit = (row: FinanceAPI.Voucher) => {
    setTarget(row);
    setModalMode('edit');
    setModalOpen(true);
  };

  const openView = (row: FinanceAPI.Voucher) => {
    setTarget(row);
    setModalMode('view');
    setModalOpen(true);
  };

  /** 行动作统一走法：同 key 在途直接短路；成功提示并刷新，失败已由拦截器提示 */
  const runRowAction = async (key: string, action: () => Promise<unknown>, successTip: string) => {
    if (!guard.current.tryStart(key)) return;
    setActingKey(key);
    try {
      await action();
      message.success(successTip);
      actionRef.current?.reload();
    } catch {
      // 拦截器已提示
    } finally {
      guard.current.finish(key);
      setActingKey(undefined);
    }
  };

  const handleAudit = (row: FinanceAPI.Voucher) =>
    runRowAction(
      `audit:${row.id}`,
      () => auditVoucher({ id: row.id }),
      `凭证 ${row.voucherNo} 已审核`,
    );

  const handlePost = (row: FinanceAPI.Voucher) =>
    runRowAction(
      `post:${row.id}`,
      () => postVoucher({ id: row.id }),
      `凭证 ${row.voucherNo} 已过账`,
    );

  const handleReverse = (row: FinanceAPI.Voucher) =>
    runRowAction(
      `reverse:${row.id}`,
      () => reverseVoucher({ id: row.id }),
      `凭证 ${row.voucherNo} 已红冲，并生成红字冲销凭证 ${row.voucherNo}-R`,
    );

  const handleDelete = (row: FinanceAPI.Voucher) =>
    runRowAction(
      `delete:${row.id}`,
      () => deleteVoucher({ id: row.id }),
      `凭证 ${row.voucherNo} 已删除`,
    );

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

  /** 导出当前筛选的全集：列表是服务端分页，另取一次全量（单次上限 200 条）再组装行 */
  const handleExport = async () => {
    try {
      const res = await listVouchers({ ...appliedFilter, page: 1, size: 200 });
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
            rows: res.data.list.map((r) => ({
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
    } catch {
      // 拦截器已提示
    }
  };

  // 操作列（页面内组装，按状态显隐；在途动作的按钮禁用）
  const actionColumn = {
    title: '操作',
    valueType: 'option' as const,
    width: 200,
    fixed: 'right' as const,
    render: (_: unknown, record: FinanceAPI.Voucher) => {
      const pending = (action: string) => actingKey === `${action}:${record.id}`;
      const doms: React.ReactNode[] = [];
      if (record.status === 'DRAFT') {
        doms.push(
          <LinkActionButton key="edit" label="编辑" onClick={() => openEdit(record)} />,
          <ConfirmActionButton
            key="audit"
            title={`确认审核凭证 ${record.voucherNo}？`}
            label="审核"
            onConfirm={() => handleAudit(record)}
            disabled={pending('audit')}
          />,
          <ConfirmActionButton
            key="delete"
            title={`确认删除凭证 ${record.voucherNo}？`}
            label="删除"
            danger
            onConfirm={() => handleDelete(record)}
            disabled={pending('delete')}
          />,
        );
      }
      if (record.status === 'APPROVED') {
        doms.push(
          <ConfirmActionButton
            key="post"
            title={`确认过账凭证 ${record.voucherNo}？过账后需红冲才能撤销`}
            label="过账"
            onConfirm={() => handlePost(record)}
            disabled={pending('post')}
          />,
        );
      }
      if (record.status === 'POSTED') {
        doms.push(
          <ConfirmActionButton
            key="reverse"
            title={`确认红冲凭证 ${record.voucherNo}？将生成红字冲销凭证`}
            label="红冲"
            danger
            onConfirm={() => handleReverse(record)}
            disabled={pending('reverse')}
          />,
        );
      }
      doms.push(<LinkActionButton key="view" label="查看" onClick={() => openView(record)} />);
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
          <ProTable<FinanceAPI.Voucher>
            actionRef={actionRef}
            rowKey="id"
            headerTitle="凭证列表"
            search={false}
            options={false}
            params={{ ...appliedFilter }}
            request={async (params) => {
              try {
                const res = await listVouchers({
                  ...appliedFilter,
                  page: params.current ?? 1,
                  size: params.pageSize ?? 10,
                });
                return { data: res.data.list, total: res.data.total, success: true };
              } catch {
                return { data: [], total: 0, success: false }; // 失败已由拦截器统一提示
              }
            }}
            columns={[...voucherListColumns, actionColumn]}
            scroll={{ x: 'max-content' }}
            pagination={{ defaultPageSize: 10, showSizeChanger: false }}
            toolBarRender={() => [
              <Button key="new" type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                新建凭证
              </Button>,
              <Button
                key="export"
                icon={<DownloadOutlined />}
                onClick={() => {
                  void handleExport();
                }}
              >
                导出 Excel
              </Button>,
            ]}
          />
        </Card>
        <VoucherFormModal
          open={modalOpen}
          mode={modalMode}
          voucher={target}
          subjects={subjects}
          onClose={() => setModalOpen(false)}
          onSuccess={() => actionRef.current?.reload()}
        />
      </DemoWatermark>
    </PageContainer>
  );
};

export default VouchersPage;
