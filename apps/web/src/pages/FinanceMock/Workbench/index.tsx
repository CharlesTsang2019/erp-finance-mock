import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DownloadOutlined,
  MinusOutlined,
  ReloadOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { history } from '@umijs/max';
import { App, Button, Card, Col, Popconfirm, Row, Statistic, Tag, Upload } from 'antd';
import dayjs from 'dayjs';
import React, { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PERIOD, PERIOD_STATUS_COLORS, PERIOD_STATUS_LABELS } from '../constants';
import { finMockExport, finMockImport, finMockReset } from '../services/storage';
import { currentEnabledPeriod, loadPeriods } from '../services/periodApi';
import { isBizSuccess } from '../services/mockApi';
import { listVouchers } from '../services/voucherApi';
import type { MockPeriod, MockVoucher } from '../services/types';
import DemoWatermark from '../components/DemoWatermark';
import { formatAmount } from '../Vouchers/voucherColumns';

/** 期末检查项状态 */
type CheckState = 'pass' | 'fail' | 'pending';

function checkIcon(state: CheckState): React.ReactNode {
  if (state === 'pass') {
    return <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />;
  }
  if (state === 'fail') {
    return <CloseCircleOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />;
  }
  return <MinusOutlined style={{ color: '#999', marginRight: 8 }} />;
}

/** 期末检查提醒卡（含未生成凭证单据占位；数据变化随 reloadKey 刷新） */
const WorkbenchChecklistCard: React.FC<{ period?: MockPeriod; reloadKey: number }> = ({
  period,
  reloadKey,
}) => {
  const currentPeriod = period?.yearMonth ?? DEFAULT_PERIOD;
  const [checks, setChecks] = useState<
    { key: string; label: string; state: CheckState; hint?: string }[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await listVouchers({ period: currentPeriod });
      if (cancelled || !isBizSuccess(res)) {
        return;
      }
      const vouchers = res.data;
      const draftCount = vouchers.filter((v) => v.status === 'DRAFT').length;
      const approvedCount = vouchers.filter((v) => v.status === 'APPROVED').length;
      setChecks([
        {
          key: 'audited',
          label: '本期凭证全部已审核',
          state: draftCount === 0 ? 'pass' : 'fail',
          hint: draftCount === 0 ? undefined : `本期还有 ${draftCount} 张草稿未审核`,
        },
        {
          key: 'posted',
          label: '本期凭证全部已过账',
          state: draftCount === 0 && approvedCount === 0 ? 'pass' : 'fail',
          hint:
            draftCount === 0 && approvedCount === 0
              ? undefined
              : `本期还有 ${draftCount + approvedCount} 张凭证未过账`,
        },
        {
          key: 'profitTransfer',
          label: '损益已结转',
          state: 'pending',
          hint: '期末处理模块（结转损益/结账）后续批次上线后提供',
        },
        {
          key: 'ungeneratedBills',
          label: '未生成凭证单据',
          state: 'pending',
          hint: '应收应付模块后续批次上线后展示未生成凭证的单据',
        },
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, [currentPeriod, reloadKey]);

  return (
    <Card
      title="期末检查提醒"
      style={{ marginTop: 16 }}
      extra={
        period ? (
          <span>
            当前期间 {period.yearMonth}
            {'　'}
            <Tag color={PERIOD_STATUS_COLORS[period.status]}>
              {PERIOD_STATUS_LABELS[period.status]}
            </Tag>
          </span>
        ) : (
          <span>当前期间 {DEFAULT_PERIOD}</span>
        )
      }
    >
      {checks.map((c) => (
        <div key={c.key} style={{ padding: '4px 0' }}>
          {checkIcon(c.state)}
          <span>{c.label}</span>
          {c.hint ? <span style={{ color: '#999', marginLeft: 8 }}>{c.hint}</span> : null}
        </div>
      ))}
    </Card>
  );
};

/**
 * 财务工作台（示范页 1）：统计卡片＋待审核凭证＋数据管理＋期末检查提醒。
 * 期末检查为本期（当前已启用期间）的演示版清单：
 * 凭证审核/过账两项按凭证数据实时计算；损益结转与未生成凭证单据属后续模块，置占位。
 */
const WorkbenchPage: React.FC = () => {
  const { message } = App.useApp();
  const [stats, setStats] = useState({ total: 0, draft: 0, posted: 0, periodDebit: 0 });
  const [draftRows, setDraftRows] = useState<MockVoucher[]>([]);
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<MockPeriod | undefined>(undefined);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const enabledPeriod = currentEnabledPeriod();
      const periods = loadPeriods();
      setPeriod(periods.find((p) => p.yearMonth === enabledPeriod));
      const all = await listVouchers();
      const drafts = await listVouchers({ status: 'DRAFT' });
      if (!isBizSuccess(all) || !isBizSuccess(drafts)) {
        message.error('加载演示数据失败');
        return;
      }
      const vouchers = all.data;
      const periodDebit = vouchers
        .filter((v) => v.period === enabledPeriod)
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
    void loadAll();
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

  // 期末检查清单由 WorkbenchChecklistCard 按当前已启用期间实时计算
  const currentPeriod = period?.yearMonth ?? DEFAULT_PERIOD;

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
                title={`${currentPeriod} 借贷发生额`}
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
        <WorkbenchChecklistCard period={period} reloadKey={stats.total} />
      </DemoWatermark>
    </PageContainer>
  );
};

export default WorkbenchPage;
