import { PlusOutlined } from '@ant-design/icons';
import { ModalForm, ProFormSelect, ProFormText, ProTable } from '@ant-design/pro-components';
import { App, Alert, Button, Card, Form, Input, Select, Space, Tag } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import DemoWatermark from '../../components/DemoWatermark';
import { ConfirmActionButton, LinkActionButton } from '../../components/listActions';
import {
  CASH_FLOW_CATEGORY_COLORS,
  CASH_FLOW_CATEGORY_LABELS,
  CASH_FLOW_CATEGORY_OPTIONS,
} from '../../constants';
import {
  deleteCashFlowItem,
  listCashFlowItems,
  saveCashFlowItem,
} from '../../services/basicDataApi';
import { isBizSuccess } from '../../services/mockApi';
import type { CashFlowItemInput, MockCashFlowItem } from '../../services/types';

interface SearchFormValues {
  category?: MockCashFlowItem['category'];
  keyword?: string;
}

/**
 * 现金流量项目（P-08）：经营/投资/筹资常用项目维护。
 * 现金类科目分录须分配现金流量项目（凭证录入联动在后续批次实现）。
 */
const CashFlowItemsPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const [rows, setRows] = useState<MockCashFlowItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<SearchFormValues>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MockCashFlowItem | undefined>(undefined);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listCashFlowItems(appliedFilter);
      if (isBizSuccess(res)) {
        setRows(res.data);
      } else {
        message.error(res.message || '加载现金流量项目失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const handleSave = async (values: CashFlowItemInput): Promise<boolean> => {
    const res = await saveCashFlowItem({ ...values, id: editing?.id });
    if (res.code === 200) {
      message.success(editing ? '项目已更新' : '项目已新增');
      loadRows();
      setFormOpen(false);
      return true;
    }
    message.error(res.message);
    return false;
  };

  const handleDelete = async (row: MockCashFlowItem) => {
    const res = await deleteCashFlowItem(row.id);
    if (res.code === 200) {
      message.success(`项目 ${row.name} 已删除`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const actionColumn = {
    title: '操作',
    valueType: 'option' as const,
    width: 130,
    fixed: 'right' as const,
    render: (_: unknown, record: MockCashFlowItem) => [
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
        title={`确认删除项目 ${record.name}？`}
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
        message="现金流量项目分经营/投资/筹资三类；现金类科目分录必须分配现金流量项目且合计等于行金额（凭证录入联动在后续批次实现）。"
      />
      <DemoWatermark>
        <Card style={{ marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={(values) => setAppliedFilter(values)}>
            <Form.Item name="category" label="类别">
              <Select
                placeholder="请选择类别"
                style={{ width: 140 }}
                allowClear
                options={CASH_FLOW_CATEGORY_OPTIONS}
              />
            </Form.Item>
            <Form.Item name="keyword" label="关键字">
              <Input placeholder="编码/名称模糊查询" style={{ width: 200 }} allowClear />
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
          <ProTable<MockCashFlowItem>
            rowKey="id"
            headerTitle="现金流量项目"
            search={false}
            options={false}
            loading={loading}
            dataSource={rows}
            columns={[
              { title: '编码', dataIndex: 'code', width: 110 },
              { title: '名称', dataIndex: 'name', width: 320, ellipsis: true },
              {
                title: '类别',
                dataIndex: 'category',
                width: 110,
                render: (_, record) => (
                  <Tag color={CASH_FLOW_CATEGORY_COLORS[record.category]}>
                    {CASH_FLOW_CATEGORY_LABELS[record.category]}
                  </Tag>
                ),
              },
              actionColumn,
            ]}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 10, showSizeChanger: false }}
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
                新增项目
              </Button>,
            ]}
          />
        </Card>
      </DemoWatermark>
      <ModalForm<CashFlowItemInput>
        title={editing ? '编辑现金流量项目' : '新增现金流量项目'}
        width={480}
        open={formOpen}
        onOpenChange={(next) => {
          if (!next) setFormOpen(false);
        }}
        modalProps={{ destroyOnHidden: true }}
        initialValues={editing ?? { category: 'OPERATION' }}
        onFinish={handleSave}
      >
        <ProFormText
          name="code"
          label="项目编码"
          placeholder="如 CF-11"
          rules={[{ required: true, message: '请输入项目编码' }]}
        />
        <ProFormText
          name="name"
          label="项目名称"
          rules={[{ required: true, message: '请输入项目名称' }]}
        />
        <ProFormSelect
          name="category"
          label="类别"
          options={CASH_FLOW_CATEGORY_OPTIONS}
          rules={[{ required: true, message: '请选择类别' }]}
        />
      </ModalForm>
    </>
  );
};

export default CashFlowItemsPage;
