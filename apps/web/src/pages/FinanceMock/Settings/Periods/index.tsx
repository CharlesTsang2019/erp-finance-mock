import { PageContainer, ProTable } from '@ant-design/pro-components';
import { App, Alert, Button, Card, Form, Popconfirm, Select, Space, Tag } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import DemoWatermark from '../../components/DemoWatermark';
import { PERIOD_STATUS_COLORS, PERIOD_STATUS_LABELS, PERIOD_STATUS_OPTIONS } from '../../constants';
import { enablePeriod, listPeriods } from '../../services/periodApi';
import type { MockPeriod, MockPeriodStatus } from '../../services/types';

interface SearchFormValues {
  status?: MockPeriodStatus;
}

/**
 * 会计期间（P-03）：期间列表＋启用动作。
 * 期间由年结自动生成（年结属期末处理模块，未上线）；结账/反结账同属期末处理域，本页不提供。
 */
const PeriodsPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const [rows, setRows] = useState<MockPeriod[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<SearchFormValues>({});

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPeriods();
      if (res.code === 200) {
        let list = res.data;
        if (appliedFilter.status) {
          list = list.filter((p) => p.status === appliedFilter.status);
        }
        setRows(list);
      } else {
        message.error(res.message || '加载期间列表失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const handleEnable = async (row: MockPeriod) => {
    const res = await enablePeriod(row.id);
    if (res.code === 200) {
      message.success(`期间 ${row.yearMonth} 已启用`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const actionColumn = {
    title: '操作',
    valueType: 'option' as const,
    width: 140,
    fixed: 'right' as const,
    render: (_: unknown, record: MockPeriod) => {
      const doms: React.ReactNode[] = [];
      if (record.status === 'NOT_STARTED') {
        doms.push(
          <Popconfirm
            key="enable"
            title={`确认启用期间 ${record.yearMonth}？启用后可录入该期间凭证`}
            onConfirm={() => handleEnable(record)}
          >
            <a>启用</a>
          </Popconfirm>,
        );
      }
      return doms.length > 0
        ? doms
        : [
            <span key="none" style={{ color: '#999' }}>
              —
            </span>,
          ];
    },
  };

  return (
    <>
      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="期间由年结一键生成（期末处理模块上线后提供）；结账/反结账属期末处理域。本页演示期间状态展示与启用（演示假设）。"
      />
      <DemoWatermark>
        <Card style={{ marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={(values) => setAppliedFilter(values)}>
            <Form.Item name="status" label="状态">
              <Select
                placeholder="请选择状态"
                style={{ width: 140 }}
                allowClear
                options={PERIOD_STATUS_OPTIONS}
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
          <ProTable<MockPeriod>
            rowKey="id"
            headerTitle="会计期间"
            search={false}
            options={false}
            loading={loading}
            dataSource={rows}
            columns={[
              { title: '期间', dataIndex: 'yearMonth', width: 140 },
              {
                title: '状态',
                dataIndex: 'status',
                width: 110,
                render: (_, record) => (
                  <Tag color={PERIOD_STATUS_COLORS[record.status]}>
                    {PERIOD_STATUS_LABELS[record.status]}
                  </Tag>
                ),
              },
              actionColumn,
            ]}
            scroll={{ x: 'max-content' }}
            pagination={false}
          />
        </Card>
      </DemoWatermark>
    </>
  );
};

export default PeriodsPage;
