import { PlusOutlined } from '@ant-design/icons';
import {
  ModalForm,
  ProFormDependency,
  ProFormSelect,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { App, Alert, Button, Card, Form, Input, Space, Tag } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import DemoWatermark from '../../components/DemoWatermark';
import { ConfirmActionButton, LinkActionButton } from '../../components/listActions';
import { AUX_DIMENSION_LABELS } from '../../constants';
import {
  deletePartnerMapping,
  listPartnerMappings,
  loadAuxItems,
  savePartnerMapping,
  togglePartnerMapping,
} from '../../services/auxApi';
import { isBizSuccess } from '../../services/mockApi';
import type { MockAuxItem, MockPartnerMapping, PartnerMappingInput } from '../../services/types';

interface SearchFormValues {
  keyword?: string;
}

/**
 * 往来单位对照（P-06）：旧系统往来单位 → 辅助档案项（限客户/供应商维度）。
 * 期初往来导入（P-10）依赖本页对照关系。
 */
const PartnerMappingsPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const [rows, setRows] = useState<MockPartnerMapping[]>([]);
  const [auxItems, setAuxItems] = useState<MockAuxItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<SearchFormValues>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MockPartnerMapping | undefined>(undefined);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPartnerMappings(appliedFilter);
      if (isBizSuccess(res)) {
        setRows(res.data);
      } else {
        message.error(res.message || '加载往来对照失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
    setAuxItems(loadAuxItems());
  }, [loadRows]);

  const itemLabel = (dimItemId: string): string => {
    const hit = auxItems.find((a) => a.id === dimItemId);
    return hit ? `${hit.code} ${hit.name}` : dimItemId;
  };

  const handleSave = async (values: PartnerMappingInput): Promise<boolean> => {
    const res = await savePartnerMapping({ ...values, id: editing?.id });
    if (isBizSuccess(res)) {
      message.success(editing ? '对照已更新' : '对照已新增');
      loadRows();
      setFormOpen(false);
      return true;
    }
    message.error(res.message);
    return false;
  };

  const handleToggle = async (row: MockPartnerMapping) => {
    const res = await togglePartnerMapping(row.id, !row.enabled);
    if (isBizSuccess(res)) {
      message.success(
        row.enabled ? `对照 ${row.partnerCode} 已停用` : `对照 ${row.partnerCode} 已启用`,
      );
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleDelete = async (row: MockPartnerMapping) => {
    const res = await deletePartnerMapping(row.id);
    if (isBizSuccess(res)) {
      message.success(`对照 ${row.partnerCode} 已删除`);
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
    render: (_: unknown, record: MockPartnerMapping) => [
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
        title={`确认${record.enabled ? '停用' : '启用'}对照 ${record.partnerCode}？`}
        label={record.enabled ? '停用' : '启用'}
        onConfirm={() => handleToggle(record)}
      />,
      <ConfirmActionButton
        key="delete"
        title={`确认删除对照 ${record.partnerCode}？`}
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
        message="往来单位对照把旧系统往来单位对应到客户/供应商辅助档案项（对应档案取自辅助核算档案页）；对照仅限客户与供应商两个维度。"
      />
      <DemoWatermark>
        <Card style={{ marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={(values) => setAppliedFilter(values)}>
            <Form.Item name="keyword" label="关键字">
              <Input placeholder="往来单位编码/名称模糊查询" style={{ width: 200 }} allowClear />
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
          <ProTable<MockPartnerMapping>
            rowKey="id"
            headerTitle="往来单位对照"
            search={false}
            options={false}
            loading={loading}
            dataSource={rows}
            columns={[
              { title: '往来单位编码', dataIndex: 'partnerCode', width: 140 },
              { title: '往来单位名称', dataIndex: 'partnerName', width: 160 },
              {
                title: '维度',
                dataIndex: 'dimension',
                width: 90,
                render: (_, record) => AUX_DIMENSION_LABELS[record.dimension],
              },
              {
                title: '对应档案项',
                dataIndex: 'dimItemId',
                width: 160,
                render: (_, record) => itemLabel(record.dimItemId),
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
                新增对照
              </Button>,
            ]}
          />
        </Card>
      </DemoWatermark>
      <ModalForm<PartnerMappingInput>
        title={editing ? `编辑对照 ${editing.partnerCode}` : '新增往来单位对照'}
        width={520}
        open={formOpen}
        onOpenChange={(next) => {
          if (!next) setFormOpen(false);
        }}
        modalProps={{ destroyOnHidden: true }}
        initialValues={editing ?? { dimension: 'CUSTOMER' }}
        onFinish={handleSave}
      >
        <ProFormText
          name="partnerCode"
          label="往来单位编码"
          placeholder="旧系统往来单位编码，如 OLD-C001"
          rules={[{ required: true, message: '请输入往来单位编码' }]}
        />
        <ProFormText
          name="partnerName"
          label="往来单位名称"
          rules={[{ required: true, message: '请输入往来单位名称' }]}
        />
        <ProFormSelect
          name="dimension"
          label="对照维度"
          options={[
            { value: 'CUSTOMER', label: AUX_DIMENSION_LABELS.CUSTOMER },
            { value: 'SUPPLIER', label: AUX_DIMENSION_LABELS.SUPPLIER },
          ]}
          rules={[{ required: true, message: '请选择对照维度' }]}
        />
        <ProFormDependency name={['dimension']}>
          {({ dimension }) => (
            <ProFormSelect
              name="dimItemId"
              label="对应辅助档案项"
              options={loadAuxItems()
                .filter((a) => a.dimension === (dimension ?? 'CUSTOMER'))
                .map((a) => ({ value: a.id, label: `${a.code} ${a.name}` }))}
              rules={[{ required: true, message: '请选择对应档案项' }]}
            />
          )}
        </ProFormDependency>
      </ModalForm>
    </>
  );
};

export default PartnerMappingsPage;
