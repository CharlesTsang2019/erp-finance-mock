import {
  EditableProTable,
  ModalForm,
  ProFormDatePicker,
  ProFormText,
} from '@ant-design/pro-components';
import ProDescriptions from '@/components/ProDescriptions';
import { App, Form, Modal, Table } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import React, { useEffect, useMemo, useRef } from 'react';
import { DEFAULT_PERIOD, roundAmount } from '../constants';
import { SUBJECT_MAP, subjectLabel } from '../components/MockSubjectSelect';
import { useDetailModalStyles } from '@/styles/useDetailModalStyles';
import { saveVoucher } from '../services/voucherApi';
import type { MockVoucher, VoucherInput } from '../services/types';
import {
  buildEntryColumns,
  formatAmount,
  readonlyEntryDataSource,
  VoucherEntryDraft,
} from './voucherColumns';

export type VoucherFormMode = 'create' | 'edit' | 'view';

interface VoucherFormModalProps {
  open: boolean;
  mode: VoucherFormMode;
  /** edit/view 态的目标凭证 */
  voucher?: MockVoucher;
  onClose: () => void;
  /** 保存成功后回调（父级刷新列表） */
  onSuccess: () => void;
}

/** 编辑态表单值形状 */
interface VoucherFormValues {
  period?: Dayjs;
  voucherDate?: Dayjs;
  summary?: string;
  entries?: VoucherEntryDraft[];
}

function emptyDraftRows(): VoucherEntryDraft[] {
  const base = Date.now();
  return [{ id: base, subjectCode: undefined, summary: '', debit: undefined, credit: undefined }];
}

/**
 * 凭证录入/编辑/查看弹窗。
 * 表单默认值一律写 initialValues（重置基线）；弹窗 destroyOnHidden 保证每次打开重建。
 */
const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
  open,
  mode,
  voucher,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const { styles } = useDetailModalStyles();
  const [form] = Form.useForm<VoucherFormValues>();
  const isView = mode === 'view';

  // 借贷互斥：监听分录变化，后填的一方有效（填借清贷／填贷清借）
  const watchEntries = Form.useWatch('entries', form) as VoucherEntryDraft[] | undefined;
  const prevEntriesRef = useRef<VoucherEntryDraft[]>([]);
  useEffect(() => {
    if (isView || !open) return;
    const hasAmount = (v?: number) => v !== undefined && v !== null;
    const cur = watchEntries ?? [];
    const prev = prevEntriesRef.current;
    let changed = false;
    const next = cur.map((row) => {
      if (!row) return row;
      const prevRow = prev.find((r) => String(r.id) === String(row.id));
      const debitChanged = (prevRow?.debit ?? undefined) !== (row.debit ?? undefined);
      const creditChanged = (prevRow?.credit ?? undefined) !== (row.credit ?? undefined);
      if (debitChanged && hasAmount(row.debit) && row.debit !== 0 && row.credit) {
        changed = true;
        return { ...row, credit: undefined };
      }
      if (creditChanged && hasAmount(row.credit) && row.credit !== 0 && row.debit) {
        changed = true;
        return { ...row, debit: undefined };
      }
      return row;
    });
    prevEntriesRef.current = cur;
    if (changed) {
      form.setFieldValue('entries', next);
    }
  }, [watchEntries, form, isView, open]);

  const totals = useMemo(() => {
    const rows = watchEntries ?? [];
    let debit = 0;
    let credit = 0;
    rows.forEach((r) => {
      debit += Number(r?.debit ?? 0);
      credit += Number(r?.credit ?? 0);
    });
    debit = roundAmount(debit);
    credit = roundAmount(credit);
    return { debit, credit, balanced: debit === credit && debit > 0 };
  }, [watchEntries]);

  const initialValues: VoucherFormValues = useMemo(() => {
    if (mode === 'edit' && voucher) {
      return {
        period: dayjs(`${voucher.period}-01`),
        voucherDate: dayjs(voucher.voucherDate),
        summary: voucher.summary,
        entries: readonlyEntryDataSource(voucher.entries),
      };
    }
    return {
      period: dayjs(`${DEFAULT_PERIOD}-01`),
      voucherDate: dayjs(),
      summary: '',
      entries: emptyDraftRows(),
    };
  }, [mode, voucher]);

  const handleSubmit = async (values: VoucherFormValues): Promise<boolean> => {
    const rows = values.entries ?? [];
    if (rows.length === 0) {
      message.error('请至少录入一条分录');
      return false;
    }
    if (rows.some((r) => !r.subjectCode)) {
      message.error('每条分录都必须选择科目');
      return false;
    }
    const input: VoucherInput = {
      id: mode === 'edit' ? voucher?.id : undefined,
      period: values.period ? dayjs(values.period).format('YYYY-MM') : DEFAULT_PERIOD,
      voucherDate: values.voucherDate ? dayjs(values.voucherDate).format('YYYY-MM-DD') : '',
      summary: values.summary ?? '',
      entries: rows.map((r) => ({
        id: String(r.id),
        subjectCode: r.subjectCode ?? '',
        subjectName: SUBJECT_MAP[r.subjectCode ?? '']?.name ?? '',
        summary: r.summary,
        debit: Number(r.debit ?? 0),
        credit: Number(r.credit ?? 0),
      })),
    };
    const res = await saveVoucher(input);
    if (res.code === 200) {
      message.success(mode === 'edit' ? '凭证已更新' : '凭证已保存为草稿');
      onSuccess();
      onClose();
      return true;
    }
    message.error(res.message);
    return false;
  };

  if (isView && voucher) {
    return (
      <Modal
        title={`凭证详情 ${voucher.voucherNo}`}
        open={open}
        onCancel={onClose}
        footer={null}
        width={720}
        destroyOnHidden
      >
        <div className={styles.modalBody}>
          <div className={styles.descriptionsWrapper}>
            <ProDescriptions column={2} size="small">
              <ProDescriptions.Item label="凭证号" span={1}>
                {voucher.voucherNo}
              </ProDescriptions.Item>
              <ProDescriptions.Item label="期间" span={1}>
                {voucher.period}
              </ProDescriptions.Item>
              <ProDescriptions.Item label="凭证日期" span={1}>
                {voucher.voucherDate}
              </ProDescriptions.Item>
              <ProDescriptions.Item label="凭证摘要" span={2}>
                {voucher.summary}
              </ProDescriptions.Item>
            </ProDescriptions>
            <Table
              size="small"
              pagination={false}
              style={{ marginTop: 12 }}
              rowKey="id"
              dataSource={readonlyEntryDataSource(voucher.entries)}
              columns={[
                { title: '分录摘要', dataIndex: 'summary', width: 180, render: (v) => v ?? '—' },
                {
                  title: '科目',
                  dataIndex: 'subjectCode',
                  width: 200,
                  render: (v) => subjectLabel(v) || '—',
                },
                {
                  title: '借方金额',
                  dataIndex: 'debit',
                  width: 140,
                  align: 'right',
                  render: (v) => formatAmount(v),
                },
                {
                  title: '贷方金额',
                  dataIndex: 'credit',
                  width: 140,
                  align: 'right',
                  render: (v) => formatAmount(v),
                },
              ]}
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={2}>
                    合计
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={2} align="right">
                    {formatAmount(voucher.entries.reduce((s, e) => s + Number(e.debit ?? 0), 0))}
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={3} align="right">
                    {formatAmount(voucher.entries.reduce((s, e) => s + Number(e.credit ?? 0), 0))}
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <ModalForm<VoucherFormValues>
      title={mode === 'edit' ? `编辑凭证 ${voucher?.voucherNo ?? ''}` : '新建凭证'}
      width={860}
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
        name="summary"
        label="凭证摘要"
        width="md"
        rules={[{ required: true, message: '请输入凭证摘要' }]}
        fieldProps={{ placeholder: '如：收到客户货款', maxLength: 100 }}
      />
      <ProFormDatePicker
        name="voucherDate"
        label="凭证日期"
        width="sm"
        rules={[{ required: true, message: '请选择凭证日期' }]}
      />
      <ProFormDatePicker
        name="period"
        label="会计期间"
        width="sm"
        fieldProps={{ picker: 'month' }}
        rules={[{ required: true, message: '请选择会计期间' }]}
      />
      <EditableProTable<VoucherEntryDraft>
        name="entries"
        rowKey="id"
        headerTitle="借贷分录"
        columns={buildEntryColumns()}
        recordCreatorProps={{
          newRecordType: 'dataSource',
          position: 'bottom',
          record: () => ({ id: Date.now() }),
          creatorButtonText: '新增分录行',
        }}
        editable={{
          type: 'multiple',
          actionRender: (_row, _config, defaultDoms) => [defaultDoms.delete],
        }}
        scroll={{ x: 'max-content' }}
        style={{ marginTop: 8 }}
      />
      <div style={{ marginTop: 8, display: 'flex', gap: 24, alignItems: 'center' }}>
        <span>借方合计：{totals.debit.toFixed(2)}</span>
        <span>贷方合计：{totals.credit.toFixed(2)}</span>
        {!totals.balanced && (
          <span style={{ color: 'red' }}>借贷不平衡：合计借方必须等于合计贷方且大于 0</span>
        )}
      </div>
    </ModalForm>
  );
};

export default VoucherFormModal;
