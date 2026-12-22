import { ReloadOutlined, UploadOutlined, DownloadOutlined } from '@ant-design/icons';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { history } from '@umijs/max';
import { App, Button, Card, Col, Popconfirm, Row, Statistic, Upload } from 'antd';
import dayjs from 'dayjs';
import React, { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PERIOD } from '../constants';
import { finMockExport, finMockImport, finMockReset } from '../services/storage';
import { listVouchers } from '../services/voucherApi';
import type { MockVoucher } from '../services/types';
import DemoWatermark from '../components/DemoWatermark';
import { formatAmount } from '../Vouchers/voucherColumns';

/** 财务工作台（示范页 1）：统计卡片＋待审核凭证＋数据管理＋期末检查占位 */
const WorkbenchPage: React.FC = () => {
  const { message } = App.useApp();
  const [stats, setStats] = useState({ total: 0, draft: 0, posted: 0, periodDebit: 0 });
  const [draftRows, setDraftRows] = useState<MockVoucher[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const all = await listVouchers();
      const drafts = await listVouchers({ status: 'DRAFT' });
      if (all.code !== 200 || drafts.code !== 200) {
        message.error('加载演示数据失败');
        return;
      }
      const vouchers = all.data;
      const periodDebit = vouchers
        .filter((v) => v.period === DEFAULT_PERIOD)
        .reduce((sum, v) => sum + v.entries.reduce((s, e) => s + Number(e.debit ?? 0), 0), 0);
      setStats({
        total: vouchers.length,
        draft: drafts.data.length,
        posted: vouchers.filter((v) => v.status === 'POSTED').length,
        periodDebit,
      });
      setDraftRows(drafts.data.slice(0, 10));
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleReset = () => {
    finMockReset();
    message.success('演示数据已重置为初始种子');
    loadAll();
  };

  const handleExportBackup = () => {
    const json = finMockExport();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finMock备份_${dayjs().format('YYYYMMDD_HHmmss')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    message.success('备份已导出');
  };

  return (
    <PageContainer header={{ title: '财务工作台' }}>
      <DemoWatermark>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic title="凭证总数" value={stats.total} suffix="张" />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic title="待审核" value={stats.draft} suffix="张" />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic title="已过账" value={stats.posted} suffix="张" />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title={`${DEFAULT_PERIOD} 借贷发生额`}
                value={stats.periodDebit}
                precision={2}
                suffix="元"
              />
            </Card>
          </Col>
        </Row>
        <Card
          title="待审核凭证（最近 10 张）"
          style={{ marginTop: 16 }}
          extra={
            <Button type="link" onClick={() => history.push('/op4/vouchers')}>
              去凭证管理
            </Button>
          }
        >
          <ProTable<MockVoucher>
            rowKey="id"
            search={false}
            options={false}
            loading={loading}
            dataSource={draftRows}
            columns={[
              { title: '凭证号', dataIndex: 'voucherNo', width: 110 },
              { title: '凭证日期', dataIndex: 'voucherDate', width: 110 },
              { title: '摘要', dataIndex: 'summary', width: 220, ellipsis: true },
              {
                title: '借方合计',
                dataIndex: 'debitTotal',
                width: 120,
                align: 'right',
                render: (_, record) =>
                  formatAmount(record.entries.reduce((s, e) => s + Number(e.debit ?? 0), 0)),
              },
              {
                title: '贷方合计',
                dataIndex: 'creditTotal',
                width: 120,
                align: 'right',
                render: (_, record) =>
                  formatAmount(record.entries.reduce((s, e) => s + Number(e.credit ?? 0), 0)),
              },
            ]}
            pagination={false}
            scroll={{ x: 'max-content' }}
          />
        </Card>
        <Card title="演示数据管理" style={{ marginTop: 16 }}>
          <Popconfirm
            title="确认重置演示数据？将清空本地改动并恢复初始种子"
            onConfirm={handleReset}
          >
            <Button icon={<ReloadOutlined />}>重置演示数据</Button>
          </Popconfirm>
          <Button
            icon={<DownloadOutlined />}
            style={{ marginLeft: 12 }}
            onClick={handleExportBackup}
          >
            导出备份
          </Button>
          <Upload
            accept=".json"
            showUploadList={false}
            style={{ marginLeft: 12 }}
            beforeUpload={(file) => {
              file
                .text()
                .then((text) => {
                  try {
                    finMockImport(text);
                    message.success('备份已导入');
                    loadAll();
                  } catch (e) {
                    message.error(e instanceof Error ? e.message : '导入失败');
                  }
                })
                .catch(() => message.error('读取备份文件失败'));
              return false;
            }}
          >
            <Button icon={<UploadOutlined />} style={{ marginLeft: 12 }}>
              导入备份
            </Button>
          </Upload>
        </Card>
        <Card title="期末检查提醒" style={{ marginTop: 16 }}>
          <span style={{ color: '#999' }}>
            占位：期末结账前检查凭证是否全部过账（后续批次实现）
          </span>
        </Card>
      </DemoWatermark>
    </PageContainer>
  );
};

export default WorkbenchPage;
