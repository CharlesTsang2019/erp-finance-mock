import {
  EditableProTable,
  ModalForm,
  ProFormDatePicker,
  ProFormText,
} from '@ant-design/pro-components';
import ProDescriptions from '@/components/ProDescriptions';
import { App, Form, Modal, Table } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_PERIOD, roundAmount } from '../constants';
import { ActionGuard } from '../shared/actionGuard';
import { subjectLabel, subjectName } from '../shared/subject';
import { useDetailModalStyles } from '@/styles/useDetailModalStyles';
import { createVoucher, updateVoucher } from '@/services/finance/voucher';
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
  voucher?: FinanceAPI.Voucher;
  /** 科目列表（父页面取一次后传入；分录列选项与科目名回填用） */
  subjects: FinanceAPI.Subject[];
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
 * 新建/编辑态编辑器（由外壳按 open 轮换 key 重挂载，form store 每次打开都是全新的）。
 * EditableProTable 使用受控 editableKeys 全量覆盖所有行：
 * 1) 初始行也是编辑态，可直接填写（修复初始行只读）；
 * 2) 点「新增分录行」时，pro-table 的表单值同步保护会保留所有已填行的内容
 *    （该保护按 editableKeys 过滤；未受控时保护集为空，已填内容会被表格内部旧数据覆盖，
 *    即「新增分录行清空已填内容」缺陷）。
 */
const VoucherFormEditor: React.FC<VoucherFormModalProps> = ({
  open,
  mode,
  voucher,
  subjects,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<VoucherFormValues>();
  // 防重复提交：同 key 在途直接短路（弹窗按钮自带 loading，这里是处理器级兜底）
  const guard = useRef(new ActionGuard());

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

  // 所有分录行恒为编辑态；新增行的 key 由 editable.onChange 回传维护
  const [editableKeys, setEditableKeys] = useState<React.Key[]>(() =>
    (initialValues.entries ?? []).map((r) => r.id),
  );

  // 借贷互斥：监听分录变化，后填的一方有效（填借清贷／填贷清借）
  const watchEntries = Form.useWatch('entries', form) as VoucherEntryDraft[] | undefined;
  const prevEntriesRef = useRef<VoucherEntryDraft[]>([]);
  useEffect(() => {
    if (!open) return;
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
  }, [watchEntries, form, open]);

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

  // 行 id 序号：Date.now() 同毫秒点两次会撞 rowKey，追加序号保证唯一
  const rowIdSeqRef = useRef(0);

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
    const body: FinanceAPI.VoucherInput = {
      period: values.period ? dayjs(values.period).format('YYYY-MM') : DEFAULT_PERIOD,
      voucherDate: values.voucherDate ? dayjs(values.voucherDate).format('YYYY-MM-DD') : '',
      summary: values.summary ?? '',
      entries: rows.map((r) => ({
        id: String(r.id),
        subjectCode: r.subjectCode ?? '',
        subjectName: subjectName(subjects, r.subjectCode ?? '') ?? '',
        summary: r.summary,
        debit: Number(r.debit ?? 0),
        credit: Number(r.credit ?? 0),
      })),
    };
    if (!guard.current.tryStart('save')) return false;
    try {
      // 新建与编辑分列；resolve 即成功（创建成功信封 code 201 由拦截器放行），不判 code
      if (mode === 'edit' && voucher) {
        await updateVoucher({ id: voucher.id }, body);
      } else {
        await createVoucher(body);
      }
      message.success(mode === 'edit' ? '凭证已更新' : '凭证已保存为草稿');
      onSuccess();
      return true; // 返回真值后 ModalForm 自行关闭并经 onOpenChange 回调 onClose
    } catch {
      return false; // 拦截器已提示；保持弹窗
    } finally {
      guard.current.finish('save');
    }
  };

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
        columns={buildEntryColumns(subjects)}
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
        <span>借方合计：{totals.debit.toFixed(2)}</span>
        <span>贷方合计：{totals.credit.toFixed(2)}</span>
        {!totals.balanced && (
          <span style={{ color: 'red' }}>借贷不平衡：合计借方必须等于合计贷方且大于 0</span>
        )}
      </div>
    </ModalForm>
  );
};

/**
 * 凭证录入/编辑/查看弹窗外壳。
 * 编辑/新建态按 open 的开合轮换给内层编辑器递增 key：每次打开都得到全新的 form store，
 * 上一次取消/关闭时未提交的输入不会残留（修复取消重开脏数据）。
 */
const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
  open,
  mode,
  voucher,
  subjects,
  onClose,
  onSuccess,
}) => {
  const { styles } = useDetailModalStyles();
  const isView = mode === 'view';

  // 渲染期同步 open 变化并轮换会话序号（React「props 变化时调整 state」模式，无闪烁）
  const [session, setSession] = useState(0);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setSession((s) => s + 1);
  }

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
                  render: (v) => subjectLabel(subjects, v) || '—',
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
    <VoucherFormEditor
      key={session}
      open={open}
      mode={mode}
      voucher={voucher}
      subjects={subjects}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
};

export default VoucherFormModal;
