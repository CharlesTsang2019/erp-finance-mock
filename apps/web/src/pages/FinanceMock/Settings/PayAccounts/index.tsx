import { PlusOutlined } from '@ant-design/icons';
import {
  ModalForm,
  ProFormDependency,
  ProFormSelect,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { App, Alert, Button, Card, Form, Input, Select, Space, Tag } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import DemoWatermark from '../../components/DemoWatermark';
import MockSubjectSelect from '../../components/MockSubjectSelect';
import { listSubjects } from '@/services/finance/settings';
import { ConfirmActionButton, LinkActionButton } from '../../components/listActions';
import { PAY_ACCOUNT_TYPE_LABELS, PAY_ACCOUNT_TYPE_OPTIONS } from '../../constants';
import {
  deletePayAccount,
  listPayAccounts,
  savePayAccount,
  togglePayAccount,
} from '../../services/basicDataApi';
import { isBizSuccess } from '../../services/mockApi';
import { subjectLabel } from '../../services/subjectApi';
import type { MockPayAccount, PayAccountInput } from '../../services/types';

interface SearchFormValues {
  type?: MockPayAccount['type'];
  keyword?: string;
}

/**
 * 付款方式与银行账户（P-07）：现金、银行转账、承兑（需求 v1 §4.2 预置）。
 * 银行账户对应到银行存款二级科目；账号演示脱敏。
 */
const PayAccountsPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const [rows, setRows] = useState<MockPayAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<SearchFormValues>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MockPayAccount | undefined>(undefined);
  // 科目列表取一次传给科目选择器（选择器自身不取数）
  const [subjects, setSubjects] = useState<FinanceAPI.Subject[]>([]);

  useEffect(() => {
    listSubjects({ page: 1, size: 200 })
      .then((res) => setSubjects(res.data.list))
      .catch(() => {
        // 失败已由拦截器统一提示
      });
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPayAccounts(appliedFilter);
      if (isBizSuccess(res)) {
        setRows(res.data);
      } else {
        message.error(res.message || '加载付款账户失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const handleSave = async (values: PayAccountInput): Promise<boolean> => {
    const res = await savePayAccount({ ...values, id: editing?.id });
    if (isBizSuccess(res)) {
      message.success(editing ? '账户已更新' : '账户已新增');
      loadRows();
      setFormOpen(false);
      return true;
    }
    message.error(res.message);
    return false;
  };

  const handleToggle = async (row: MockPayAccount) => {
    const res = await togglePayAccount(row.id, !row.enabled);
    if (isBizSuccess(res)) {
      message.success(row.enabled ? `账户 ${row.name} 已停用` : `账户 ${row.name} 已启用`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleDelete = async (row: MockPayAccount) => {
    const res = await deletePayAccount(row.id);
    if (isBizSuccess(res)) {
      message.success(`账户 ${row.name} 已删除`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const actionColumn = {
    title: '操作',
    valueType: 'option' as const,
    width: 180,
    fixed: 'right' as const,
    render: (_: unknown, record: MockPayAccount) => [
      <LinkActionButton
        key="edit"
        label="编辑"
        onClick={() => {
          setEditing(record);
          setFormOpen(true);
        }}
      />,
      <ConfirmActionButton
        key="toggle"
        title={`确认${record.enabled ? '停用' : '启用'}账户 ${record.name}？`}
        label={record.enabled ? '停用' : '启用'}
        onConfirm={() => handleToggle(record)}
      />,
      <ConfirmActionButton
        key="delete"
        title={`确认删除账户 ${record.name}？`}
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
        message="预置付款方式：现金、银行转账、承兑；银行账户对应到银行存款二级科目。账号为演示脱敏数据（演示假设）。"
      />
      <DemoWatermark>
        <Card style={{ marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={(values) => setAppliedFilter(values)}>
            <Form.Item name="type" label="类型">
              <Select
                placeholder="请选择类型"
                style={{ width: 140 }}
                allowClear
                options={PAY_ACCOUNT_TYPE_OPTIONS}
              />
            </Form.Item>
            <Form.Item name="keyword" label="名称">
              <Input placeholder="名称模糊查询" style={{ width: 160 }} allowClear />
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
          <ProTable<MockPayAccount>
            rowKey="id"
            headerTitle="付款方式与银行账户"
            search={false}
            options={false}
            loading={loading}
            dataSource={rows}
            columns={[
              {
                title: '类型',
                dataIndex: 'type',
                width: 100,
                render: (_, record) => PAY_ACCOUNT_TYPE_LABELS[record.type],
              },
              { title: '名称', dataIndex: 'name', width: 160 },
              {
                title: '账号（脱敏）',
                dataIndex: 'accountNo',
                width: 180,
                render: (v) => v ?? '—',
              },
              { title: '币种', dataIndex: 'currency', width: 80 },
              {
                title: '对应科目',
                dataIndex: 'subjectCode',
                width: 160,
                render: (_, record) => subjectLabel(record.subjectCode) || '—',
              },
              {
                title: '状态',
                dataIndex: 'enabled',
                width: 90,
                render: (_, record) =>
                  record.enabled ? <Tag color="success">启用</Tag> : <Tag>停用</Tag>,
              },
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
                新增账户
              </Button>,
            ]}
          />
        </Card>
      </DemoWatermark>
      <ModalForm<PayAccountInput>
        title={editing ? `编辑账户 ${editing.name}` : '新增付款账户'}
        width={520}
        open={formOpen}
        onOpenChange={(next) => {
          if (!next) setFormOpen(false);
        }}
        modalProps={{ destroyOnHidden: true }}
        initialValues={editing ?? { type: 'CASH', currency: 'CNY' }}
        onFinish={handleSave}
      >
        <ProFormSelect
          name="type"
          label="类型"
          options={PAY_ACCOUNT_TYPE_OPTIONS}
          rules={[{ required: true, message: '请选择类型' }]}
        />
        <ProFormText
          name="name"
          label="名称"
          rules={[{ required: true, message: '请输入账户名称' }]}
        />
        <ProFormDependency name={['type']}>
          {({ type }) =>
            type === 'BANK' ? (
              <ProFormText
                name="accountNo"
                label="账号（可脱敏）"
                placeholder="如 6222 **** **** 0003"
                rules={[{ required: true, message: '银行转账账户必须填写账号' }]}
              />
            ) : null
          }
        </ProFormDependency>
        <ProFormText
          name="currency"
          label="币种"
          disabled
          initialValue="CNY"
          rules={[{ required: true, message: '请输入币种' }]}
        />
        <Form.Item name="subjectCode" label="对应科目">
          <MockSubjectSelect subjects={subjects} placeholder="请选择对应科目（可选）" />
        </Form.Item>
      </ModalForm>
    </>
  );
};

export default PayAccountsPage;
