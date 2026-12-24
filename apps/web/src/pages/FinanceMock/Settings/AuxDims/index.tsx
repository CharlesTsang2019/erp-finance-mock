import { PlusOutlined } from '@ant-design/icons';
import { ModalForm, ProFormSelect, ProFormText, ProTable } from '@ant-design/pro-components';
import { App, Alert, Button, Card, Form, Input, Select, Space, Tag } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import DemoWatermark from '../../components/DemoWatermark';
import { ConfirmActionButton, LinkActionButton } from '../../components/listActions';
import { AUX_DIMENSION_COLORS, AUX_DIMENSION_LABELS, AUX_DIMENSION_OPTIONS } from '../../constants';
import { deleteAuxItem, listAuxItems, saveAuxItem, toggleAuxItem } from '../../services/auxApi';
import { isBizSuccess } from '../../services/mockApi';
import type { AuxItemInput, MockAuxItem } from '../../services/types';

interface SearchFormValues {
  dimension?: MockAuxItem['dimension'];
  keyword?: string;
}

/**
 * 辅助核算档案（P-05）：五维档案（客户/供应商/部门/员工/项目）维护。
 * 往来科目必须挂客户或供应商维度（挂接关系在会计科目页维护）。
 */
const AuxDimsPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const [rows, setRows] = useState<MockAuxItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<SearchFormValues>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MockAuxItem | undefined>(undefined);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listAuxItems(appliedFilter);
      if (isBizSuccess(res)) {
        setRows(res.data);
      } else {
        message.error(res.message || '加载辅助档案失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const handleSave = async (values: AuxItemInput): Promise<boolean> => {
    const res = await saveAuxItem({ ...values, id: editing?.id });
    if (res.code === 200) {
      message.success(editing ? '档案已更新' : '档案已新增');
      loadRows();
      setFormOpen(false);
      return true;
    }
    message.error(res.message);
    return false;
  };

  const handleToggle = async (row: MockAuxItem) => {
    const res = await toggleAuxItem(row.id, !row.enabled);
    if (res.code === 200) {
      message.success(row.enabled ? `档案 ${row.name} 已停用` : `档案 ${row.name} 已启用`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleDelete = async (row: MockAuxItem) => {
    const res = await deleteAuxItem(row.id);
    if (res.code === 200) {
      message.success(`档案 ${row.name} 已删除`);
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
    render: (_: unknown, record: MockAuxItem) => [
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
        title={record.enabled ? `确认停用档案 ${record.name}？` : `确认启用档案 ${record.name}？`}
        label={record.enabled ? '停用' : '启用'}
        onConfirm={() => handleToggle(record)}
      />,
      <ConfirmActionButton
        key="delete"
        title={`确认删除档案 ${record.name}？被对照引用的档案只能停用`}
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
        message="辅助核算维度：客户、供应商、部门、员工、项目；往来科目必须挂客户或供应商维度（在会计科目页挂接）。客户可引用新系统客户档案，也允许独立档案（演示假设）。"
      />
      <DemoWatermark>
        <Card style={{ marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={(values) => setAppliedFilter(values)}>
            <Form.Item name="dimension" label="维度">
              <Select
                placeholder="请选择维度"
                style={{ width: 140 }}
                allowClear
                options={AUX_DIMENSION_OPTIONS}
              />
            </Form.Item>
            <Form.Item name="keyword" label="关键字">
              <Input placeholder="编码/名称模糊查询" style={{ width: 180 }} allowClear />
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
          <ProTable<MockAuxItem>
            rowKey="id"
            headerTitle="辅助核算档案"
            search={false}
            options={false}
            loading={loading}
            dataSource={rows}
            columns={[
              { title: '编码', dataIndex: 'code', width: 110 },
              { title: '名称', dataIndex: 'name', width: 180 },
              {
                title: '维度',
                dataIndex: 'dimension',
                width: 100,
                render: (_, record) => (
                  <Tag color={AUX_DIMENSION_COLORS[record.dimension]}>
                    {AUX_DIMENSION_LABELS[record.dimension]}
                  </Tag>
                ),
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
                新增档案
              </Button>,
            ]}
          />
        </Card>
      </DemoWatermark>
      <ModalForm<AuxItemInput>
        title={editing ? `编辑档案 ${editing.code}` : '新增辅助档案'}
        width={480}
        open={formOpen}
        onOpenChange={(next) => {
          if (!next) setFormOpen(false);
        }}
        modalProps={{ destroyOnHidden: true }}
        initialValues={editing ?? { dimension: 'CUSTOMER', code: '', name: '' }}
        onFinish={handleSave}
      >
        <ProFormSelect
          name="dimension"
          label="维度"
          disabled={!!editing}
          options={AUX_DIMENSION_OPTIONS}
          extra={editing ? '档案维度不可修改' : undefined}
          rules={[{ required: true, message: '请选择维度' }]}
        />
        <ProFormText
          name="code"
          label="档案编码"
          placeholder="如 C004"
          rules={[{ required: true, message: '请输入档案编码' }]}
        />
        <ProFormText
          name="name"
          label="档案名称"
          rules={[{ required: true, message: '请输入档案名称' }]}
        />
      </ModalForm>
    </>
  );
};

export default AuxDimsPage;
