import { PlusOutlined } from '@ant-design/icons';
import {
  EditableProTable,
  ModalForm,
  ProFormSelect,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import ProDescriptions from '@/components/ProDescriptions';
import { App, Alert, Button, Card, Form, Input, Modal, Select, Space, Table, Tag } from 'antd';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDetailModalStyles } from '@/styles/useDetailModalStyles';
import DemoWatermark from '../../components/DemoWatermark';
import { ConfirmActionButton, LinkActionButton } from '../../components/listActions';
import {
  AUX_DIMENSION_LABELS,
  AUX_DIMENSION_OPTIONS,
  DOC_TYPE_COLORS,
  DOC_TYPE_LABELS,
  DOC_TYPE_OPTIONS,
  DIRECTION_LABELS,
  DIRECTION_OPTIONS,
  roundAmount,
} from '../../constants';
import { isBizSuccess } from '../../services/mockApi';
import { entrySubjectOptions, subjectLabel } from '../../services/subjectApi';
import {
  demoCreditTotal,
  demoDebitTotal,
  deleteTemplate,
  listTemplates,
  saveTemplate,
} from '../../services/voucherTemplateApi';
import type {
  MockTemplateEntry,
  MockVoucherTemplate,
  VoucherTemplateFilter,
} from '../../services/types';

interface SearchFormValues {
  keyword?: string;
  applicableType?: MockVoucherTemplate['applicableTypes'][number];
}

/** 分录行编辑中间态（行内编辑允许字段为空） */
type TemplateEntryDraft = Partial<Omit<MockTemplateEntry, 'id'>> & { id: React.Key };

interface TemplateFormValues {
  code?: string;
  name?: string;
  applicableTypes?: string[];
  entries?: TemplateEntryDraft[];
}

/** 模板分录列（编辑态；科目选项＝entrySubjectOptions，仅未封存末级科目） */
function buildTemplateEntryColumns(): ProColumns<TemplateEntryDraft>[] {
  return [
    {
      title: '方向',
      dataIndex: 'direction',
      width: 90,
      valueType: 'select',
      render: (_, record) => (record?.direction ? DIRECTION_LABELS[record.direction] : '—'),
      fieldProps: { options: DIRECTION_OPTIONS, placeholder: '方向' },
    },
    {
      title: '科目',
      dataIndex: 'subjectCode',
      width: 170,
      valueType: 'select',
      render: (_, record) => subjectLabel(record?.subjectCode) || '—',
      fieldProps: {
        options: entrySubjectOptions().map((s) => ({
          value: s.code,
          label: `${s.code} ${s.name}`,
        })),
        showSearch: true,
        optionFilterProp: 'label',
        placeholder: '请选择科目',
      },
    },
    {
      title: '金额公式',
      dataIndex: 'amountExpr',
      width: 160,
      render: (_, record) => record?.amountExpr ?? '—',
      fieldProps: { placeholder: '如 {含税金额}' },
    },
    {
      title: '辅助核算来源',
      dataIndex: 'auxDimension',
      width: 130,
      valueType: 'select',
      render: (_, record) =>
        record?.auxDimension ? AUX_DIMENSION_LABELS[record.auxDimension] : '—',
      fieldProps: { options: AUX_DIMENSION_OPTIONS, placeholder: '可选' },
    },
    {
      title: '摘要公式',
      dataIndex: 'summaryExpr',
      width: 170,
      render: (_, record) => record?.summaryExpr ?? '—',
      fieldProps: { placeholder: '如 应收货款（{单据号}）' },
    },
    {
      title: '样例金额',
      dataIndex: 'demoAmount',
      width: 110,
      align: 'right',
      valueType: 'digit',
      render: (_, record) =>
        record?.demoAmount === undefined ? '—' : Number(record.demoAmount).toFixed(2),
      fieldProps: { precision: 2, min: 0, style: { width: '100%' }, placeholder: '样例金额' },
    },
    { title: '操作', valueType: 'option', width: 60, align: 'center' },
  ];
}

/** 新增/编辑模板弹窗（试算合计实时展示，借贷不平不能保存） */
const TemplateFormModal: React.FC<{
  open: boolean;
  editing?: MockVoucherTemplate;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ open, editing, onClose, onSuccess }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<TemplateFormValues>();

  const initialValues: TemplateFormValues = useMemo(() => {
    if (editing) {
      return {
        code: editing.code,
        name: editing.name,
        applicableTypes: editing.applicableTypes,
        entries: editing.entries.map((e) => ({ ...e })),
      };
    }
    return { applicableTypes: [], entries: [] };
  }, [editing]);

  const [editableKeys, setEditableKeys] = useState<React.Key[]>(() =>
    (initialValues.entries ?? []).map((r) => r.id),
  );

  const watchEntries = Form.useWatch('entries', form) as TemplateEntryDraft[] | undefined;
  const totals = useMemo(() => {
    const list = watchEntries ?? [];
    const debit = roundAmount(
      list
        .filter((r) => r?.direction === 'DEBIT')
        .reduce((s, r) => s + Number(r?.demoAmount ?? 0), 0),
    );
    const credit = roundAmount(
      list
        .filter((r) => r?.direction === 'CREDIT')
        .reduce((s, r) => s + Number(r?.demoAmount ?? 0), 0),
    );
    return { debit, credit, balanced: debit === credit && debit > 0 };
  }, [watchEntries]);

  const rowIdSeqRef = useRef(0);

  const handleSubmit = async (values: TemplateFormValues): Promise<boolean> => {
    const drafts = values.entries ?? [];
    if (drafts.some((r) => !r.direction)) {
      message.error('每条模板分录都必须选择借贷方向');
      return false;
    }
    const entries: MockTemplateEntry[] = drafts.map((r, i) => ({
      id: `${i + 1}`,
      direction: r.direction as MockTemplateEntry['direction'],
      subjectCode: r.subjectCode ?? '',
      subjectName: '',
      amountExpr: r.amountExpr ?? '',
      auxDimension: r.auxDimension || undefined,
      summaryExpr: r.summaryExpr || undefined,
      demoAmount: Number(r.demoAmount ?? 0),
    }));
    const res = await saveTemplate({
      id: editing?.id,
      code: values.code ?? '',
      name: values.name ?? '',
      applicableTypes: (values.applicableTypes ?? []) as MockVoucherTemplate['applicableTypes'],
      entries,
    });
    if (isBizSuccess(res)) {
      message.success(editing ? '模板已更新' : '模板已新增');
      onSuccess();
      onClose();
      return true;
    }
    message.error(res.message);
    return false;
  };

  return (
    <ModalForm<TemplateFormValues>
      title={editing ? `编辑模板 ${editing.code}` : '新增凭证模板'}
      width={920}
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      form={form}
      initialValues={initialValues}
      modalProps={{ destroyOnHidden: true }}
      onFinish={handleSubmit}
    >
      <ProFormText
        name="code"
        label="模板编码"
        placeholder="如 TPL-DEP（计提折旧）"
        rules={[{ required: true, message: '请输入模板编码' }]}
      />
      <ProFormText
        name="name"
        label="模板名称"
        rules={[{ required: true, message: '请输入模板名称' }]}
      />
      <ProFormSelect
        name="applicableTypes"
        label="适用单据类型"
        mode="multiple"
        options={DOC_TYPE_OPTIONS}
        rules={[{ required: true, message: '请至少选择一种适用单据类型' }]}
      />
      <EditableProTable<TemplateEntryDraft>
        name="entries"
        rowKey="id"
        headerTitle="模板分录"
        columns={buildTemplateEntryColumns()}
        recordCreatorProps={{
          newRecordType: 'dataSource',
          position: 'bottom',
          record: () => {
            rowIdSeqRef.current += 1;
            return { id: `${Date.now()}-${rowIdSeqRef.current}` };
          },
          creatorButtonText: '新增分录行',
        }}
        editable={{
          type: 'multiple',
          editableKeys,
          onChange: setEditableKeys,
          actionRender: (_row, _config, defaultDoms) => [defaultDoms.delete],
        }}
        scroll={{ x: 'max-content' }}
        style={{ marginTop: 8 }}
      />
      <div style={{ marginTop: 8, display: 'flex', gap: 24, alignItems: 'center' }}>
        <span>样例借方合计：{totals.debit.toFixed(2)}</span>
        <span>样例贷方合计：{totals.credit.toFixed(2)}</span>
        {!totals.balanced && (
          <span style={{ color: 'red' }}>试算不通过：借方合计必须等于贷方合计且大于 0</span>
        )}
      </div>
    </ModalForm>
  );
};

/** 模板分录样例合计行（模块级纯函数，避免在组件内定义组件——S6478） */
function renderEntriesSummary(entries: MockTemplateEntry[]): React.ReactElement {
  return (
    <Table.Summary.Row>
      <Table.Summary.Cell index={0} colSpan={5}>
        样例合计
      </Table.Summary.Cell>
      <Table.Summary.Cell index={5} align="right">
        {demoDebitTotal(entries).toFixed(2)} / {demoCreditTotal(entries).toFixed(2)}
      </Table.Summary.Cell>
    </Table.Summary.Row>
  );
}

/** 模板详情弹窗 */
const TemplateViewModal: React.FC<{
  open: boolean;
  template?: MockVoucherTemplate;
  onClose: () => void;
}> = ({ open, template, onClose }) => {
  const { styles } = useDetailModalStyles();
  if (!template) {
    return null;
  }
  return (
    <Modal
      title={`模板详情 ${template.code}`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={860}
      destroyOnHidden
    >
      <div className={styles.modalBody}>
        <div className={styles.descriptionsWrapper}>
          <ProDescriptions column={2} size="small">
            <ProDescriptions.Item label="模板编码">{template.code}</ProDescriptions.Item>
            <ProDescriptions.Item label="模板名称">{template.name}</ProDescriptions.Item>
            <ProDescriptions.Item label="适用单据类型" span={2}>
              {template.applicableTypes.map((t) => (
                <Tag key={t} color={DOC_TYPE_COLORS[t]}>
                  {DOC_TYPE_LABELS[t]}
                </Tag>
              ))}
            </ProDescriptions.Item>
          </ProDescriptions>
          <Table
            size="small"
            pagination={false}
            style={{ marginTop: 12 }}
            rowKey="id"
            dataSource={template.entries}
            columns={[
              {
                title: '方向',
                dataIndex: 'direction',
                width: 70,
                render: (v) => DIRECTION_LABELS[v as keyof typeof DIRECTION_LABELS],
              },
              {
                title: '科目',
                dataIndex: 'subjectCode',
                width: 160,
                render: (v) => subjectLabel(v) || '—',
              },
              {
                title: '金额公式',
                dataIndex: 'amountExpr',
                width: 140,
                render: (v) => v ?? '—',
              },
              {
                title: '辅助核算来源',
                dataIndex: 'auxDimension',
                width: 110,
                render: (v) =>
                  v ? AUX_DIMENSION_LABELS[v as keyof typeof AUX_DIMENSION_LABELS] : '—',
              },
              {
                title: '摘要公式',
                dataIndex: 'summaryExpr',
                width: 170,
                render: (v) => v ?? '—',
              },
              {
                title: '样例金额',
                dataIndex: 'demoAmount',
                width: 100,
                align: 'right',
                render: (v) => Number(v ?? 0).toFixed(2),
              },
            ]}
            summary={() => renderEntriesSummary(template.entries)}
          />
          <Alert
            style={{ marginTop: 12 }}
            type="info"
            showIcon
            message="金额/摘要公式为静态文本，单据生成凭证的公式取数在后续批次实现（演示假设）。"
          />
        </div>
      </div>
    </Modal>
  );
};

/**
 * 凭证模板（P-09）：快速录入与单据生成凭证的分录骨架（生成联动在后续批次）。
 * 保存前试算＝样例借方合计必须等于贷方合计且大于 0（演示假设，需求 v1 §4.3）。
 */
const VoucherTemplatesPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const [rows, setRows] = useState<MockVoucherTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<VoucherTemplateFilter>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MockVoucherTemplate | undefined>(undefined);
  const [viewTarget, setViewTarget] = useState<MockVoucherTemplate | undefined>(undefined);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listTemplates(appliedFilter);
      if (isBizSuccess(res)) {
        setRows(res.data);
      } else {
        message.error(res.message || '加载凭证模板失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const handleDelete = async (row: MockVoucherTemplate) => {
    const res = await deleteTemplate(row.id);
    if (isBizSuccess(res)) {
      message.success(`模板 ${row.name} 已删除`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleSearch = () => {
    const values = searchForm.getFieldsValue();
    setAppliedFilter({
      keyword: values.keyword?.trim() || undefined,
      applicableType: values.applicableType,
    });
  };

  const actionColumn = {
    title: '操作',
    valueType: 'option' as const,
    width: 150,
    fixed: 'right' as const,
    render: (_: unknown, record: MockVoucherTemplate) => [
      <LinkActionButton key="view" label="查看" onClick={() => setViewTarget(record)} />,
      <LinkActionButton
        key="edit"
        label="编辑"
        onClick={() => {
          setEditing(record);
          setFormOpen(true);
        }}
      />,
      <ConfirmActionButton
        key="delete"
        title={`确认删除模板 ${record.name}？`}
        label="删除"
        danger
        onConfirm={() => handleDelete(record)}
      />,
    ],
  };

  return (
    <>
      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="模板分录定义借贷方向、科目、金额公式与辅助核算来源；用于快速录入与单据生成凭证（生成联动在后续批次实现）。保存前按样例金额试算，借贷不平不能保存（演示假设）。"
      />
      <DemoWatermark>
        <Card style={{ marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={handleSearch}>
            <Form.Item name="keyword" label="关键字">
              <Input placeholder="编码/名称模糊查询" style={{ width: 180 }} allowClear />
            </Form.Item>
            <Form.Item name="applicableType" label="适用单据">
              <Select
                placeholder="请选择"
                style={{ width: 130 }}
                allowClear
                options={DOC_TYPE_OPTIONS}
              />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit">
                  查询
                </Button>
                <Button
                  onClick={() => {
                    searchForm.resetFields();
                    setAppliedFilter({});
                  }}
                >
                  重置
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
        <Card styles={{ body: { paddingTop: 8 } }}>
          <ProTable<MockVoucherTemplate>
            rowKey="id"
            headerTitle="凭证模板"
            search={false}
            options={false}
            loading={loading}
            dataSource={rows}
            columns={[
              { title: '编码', dataIndex: 'code', width: 110 },
              { title: '名称', dataIndex: 'name', width: 150 },
              {
                title: '适用单据类型',
                dataIndex: 'applicableTypes',
                width: 180,
                render: (_, record) =>
                  record.applicableTypes.map((t) => (
                    <Tag key={t} color={DOC_TYPE_COLORS[t]}>
                      {DOC_TYPE_LABELS[t]}
                    </Tag>
                  )),
              },
              {
                title: '分录数',
                dataIndex: 'entryCount',
                width: 80,
                align: 'center',
                render: (_, record) => record.entries.length,
              },
              {
                title: '样例借方合计',
                dataIndex: 'demoDebit',
                width: 120,
                align: 'right',
                render: (_, record) => demoDebitTotal(record.entries).toFixed(2),
              },
              {
                title: '样例贷方合计',
                dataIndex: 'demoCredit',
                width: 120,
                align: 'right',
                render: (_, record) => demoCreditTotal(record.entries).toFixed(2),
              },
              { title: '更新时间', dataIndex: 'updatedAt', width: 150 },
              actionColumn,
            ]}
            scroll={{ x: 'max-content' }}
            pagination={false}
            toolBarRender={() => [
              <Button
                key="new"
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setEditing(undefined);
                  setFormOpen(true);
                }}
              >
                新增模板
              </Button>,
            ]}
          />
        </Card>
      </DemoWatermark>
      <TemplateFormModal
        open={formOpen}
        editing={editing}
        onClose={() => setFormOpen(false)}
        onSuccess={loadRows}
      />
      <TemplateViewModal
        open={!!viewTarget}
        template={viewTarget}
        onClose={() => setViewTarget(undefined)}
      />
    </>
  );
};

export default VoucherTemplatesPage;
