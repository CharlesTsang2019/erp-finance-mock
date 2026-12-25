import { EditOutlined } from '@ant-design/icons';
import { ModalForm, ProFormSelect, ProFormSwitch, ProFormText } from '@ant-design/pro-components';
import ProDescriptions from '@/components/ProDescriptions';
import { App, Alert, Button, Card, Tag } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import DemoWatermark from '../../components/DemoWatermark';
import { PERIOD_STATUS_LABELS } from '../../constants';
import { getBook, updateBook } from '../../services/bookApi';
import { isBizSuccess } from '../../services/mockApi';
import { listPeriods, loadPeriods } from '../../services/periodApi';
import type { BookInput, MockBook, MockPeriod } from '../../services/types';

/** 是/否 展示 */
function yesNo(value: boolean): string {
  return value ? '是' : '否';
}

/**
 * 账套参数（P-02）：单账套演示。
 * 参数分两组展示——账套信息＋业务参数；制审分离与现金流量必填为强制参数不开放编辑。
 */
const BookPage: React.FC = () => {
  const { message } = App.useApp();
  const [book, setBook] = useState<MockBook | undefined>(undefined);
  const [periods, setPeriods] = useState<MockPeriod[]>([]);
  const [editOpen, setEditOpen] = useState(false);

  const loadAll = useCallback(async () => {
    const res = await getBook();
    if (isBizSuccess(res)) {
      setBook(res.data);
    } else {
      message.error(res.message || '加载账套参数失败');
    }
    const periodRes = await listPeriods();
    if (isBizSuccess(periodRes)) {
      setPeriods(periodRes.data);
    }
  }, [message]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUpdate = async (values: Partial<MockBook>): Promise<boolean> => {
    const input: BookInput = {
      name: values.name,
      standard: values.standard,
      enabledPeriod: values.enabledPeriod,
      subjectLevelPattern: values.subjectLevelPattern,
      voucherNoMode: values.voucherNoMode,
      autoPostAfterAudit: values.autoPostAfterAudit,
      ledgerIncludeUnposted: values.ledgerIncludeUnposted,
      postAllBeforeClose: values.postAllBeforeClose,
      negativeReclass: values.negativeReclass,
    };
    const res = await updateBook(input);
    if (isBizSuccess(res)) {
      message.success('账套参数已更新');
      loadAll();
      setEditOpen(false);
      return true;
    }
    message.error(res.message);
    return false;
  };

  if (!book) {
    return null;
  }

  return (
    <DemoWatermark>
      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="账套字段为表结构预留，一期只建演示公司一个账套（演示假设）；「强制」参数为业务规则，不开放编辑。"
      />
      <Card
        title="账套信息"
        extra={
          <Button type="primary" icon={<EditOutlined />} onClick={() => setEditOpen(true)}>
            编辑参数
          </Button>
        }
      >
        <ProDescriptions column={2} size="small">
          <ProDescriptions.Item label="账套编码">{book.code}</ProDescriptions.Item>
          <ProDescriptions.Item label="账套名称">{book.name}</ProDescriptions.Item>
          <ProDescriptions.Item label="会计准则">{book.standard}</ProDescriptions.Item>
          <ProDescriptions.Item label="启用期间">
            {book.enabledPeriod}
            {periods
              .filter((p) => p.id === book.enabledPeriod)
              .map((p) => (
                <Tag key={p.id} style={{ marginLeft: 8 }}>
                  {PERIOD_STATUS_LABELS[p.status]}
                </Tag>
              ))}
          </ProDescriptions.Item>
          <ProDescriptions.Item label="科目编码级次">
            {book.subjectLevelPattern}
          </ProDescriptions.Item>
          <ProDescriptions.Item label="凭证编号方式">{book.voucherNoMode}</ProDescriptions.Item>
          <ProDescriptions.Item label="更新时间">{book.updatedAt}</ProDescriptions.Item>
        </ProDescriptions>
      </Card>
      <Card title="业务参数" style={{ marginTop: 16 }}>
        <ProDescriptions column={2} size="small">
          <ProDescriptions.Item label="审核后自动过账">
            {yesNo(book.autoPostAfterAudit)}
          </ProDescriptions.Item>
          <ProDescriptions.Item label="账簿含未过账凭证">
            {yesNo(book.ledgerIncludeUnposted)}
          </ProDescriptions.Item>
          <ProDescriptions.Item label="结账前必须全部过账">
            {yesNo(book.postAllBeforeClose)}
          </ProDescriptions.Item>
          <ProDescriptions.Item label="报表负数重分类">
            {yesNo(book.negativeReclass)}
          </ProDescriptions.Item>
          <ProDescriptions.Item label="制单人与审核人必须不同">
            {yesNo(book.makerAuditorSeparate)} <Tag color="red">强制</Tag>
          </ProDescriptions.Item>
          <ProDescriptions.Item label="现金流量项目必填">
            {yesNo(book.cashFlowRequired)} <Tag color="red">强制</Tag>
          </ProDescriptions.Item>
        </ProDescriptions>
      </Card>
      <ModalForm<Partial<MockBook>>
        title="编辑账套参数"
        width={560}
        open={editOpen}
        onOpenChange={(next) => {
          if (!next) setEditOpen(false);
        }}
        modalProps={{ destroyOnHidden: true }}
        initialValues={book}
        onFinish={handleUpdate}
      >
        <ProFormText
          name="name"
          label="账套名称"
          rules={[{ required: true, message: '请输入账套名称' }]}
        />
        <ProFormSelect
          name="standard"
          label="会计准则"
          options={[{ value: '小企业会计准则', label: '小企业会计准则' }]}
          rules={[{ required: true, message: '请选择会计准则' }]}
        />
        <ProFormSelect
          name="enabledPeriod"
          label="启用期间"
          options={loadPeriods()
            .filter((p) => p.status !== 'CLOSED')
            .map((p) => ({ value: p.id, label: p.yearMonth }))}
          rules={[{ required: true, message: '请选择启用期间' }]}
          extra="仅未结账期间可选"
        />
        <ProFormSelect
          name="subjectLevelPattern"
          label="科目编码级次"
          options={[{ value: '4-2-2-2', label: '4-2-2-2' }]}
          rules={[{ required: true, message: '请选择科目编码级次' }]}
        />
        <ProFormSelect
          name="voucherNoMode"
          label="凭证编号方式"
          options={[{ value: '按期间连续', label: '按期间连续' }]}
          rules={[{ required: true, message: '请选择凭证编号方式' }]}
        />
        <ProFormSwitch name="autoPostAfterAudit" label="审核后自动过账" />
        <ProFormSwitch name="ledgerIncludeUnposted" label="账簿含未过账凭证" />
        <ProFormSwitch name="postAllBeforeClose" label="结账前必须全部过账" />
        <ProFormSwitch name="negativeReclass" label="报表负数重分类" />
      </ModalForm>
    </DemoWatermark>
  );
};

export default BookPage;
