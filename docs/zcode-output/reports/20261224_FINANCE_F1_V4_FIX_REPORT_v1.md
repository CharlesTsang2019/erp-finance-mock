# F1｜V4 凭证新建流程缺陷修复——实施报告 v1

> 仓库：`CharlesTsang2019/erp-finance-mock`｜分支：`feat/v4-fix`｜代码基点：`main@85499ec`｜代码提交：`42bd008`
> 审查基线：本分支分支尖 commit（见交付说明；本报告为分支上的 docs 提交，不改代码）
> 状态：DRAFT（待 ChatGPT 独立审查）

## 1. 任务与范围

修复 V4 凭证新建流程的三处缺陷（F1 批次 0）：

1. 新增分录行时，已填写内容被清空（新建流程不可用）。
2. 初始分录行只读、无法编辑。
3. 弹窗取消重开后脏数据残留。

约束：优先修改 `VoucherFormModal.tsx`；不升级 pro-components；不新增运行时依赖。

## 2. 根因分析

组件使用 `EditableProTable`（`@ant-design/pro-components` 3.1.15-2，name 模式）。阅读该版本源码（`es/table/components/EditableTable/index.js`、`es/utils/useEditableArray/index.js`）确认三处根因：

**缺陷 1（新增行清空已填内容）**：name 模式下，行内单元格的值直接写在父表单的 `entries` 字段里；表格内部另有一份 dataSource 状态。`EditableTableFormItemControl`（index.js:650-665）以 `React.memo` 只透传 `tableProps/form`，把 Form.Item 注入的 `value` 吞掉，因此**表格内部 dataSource 永远不知道用户已输入的值**。点「新增分录行」时 `addEditRecord`（useEditableArray:976-1018）基于内部 dataSource 追加新行，经 `onDataSourceChange`（index.js:605-627）调 `syncFormValuesExcludingEditing` 把内部列表**整体回写**父表单；该同步的保护逻辑按 `props.editable?.editableKeys` 过滤「正在编辑的行」，而原代码没有传入受控 `editableKeys` → 保护集为空 → 已填行被内部旧数据覆盖，内容清空。组件测试实证：已填行在再次新增后变回空值。

**缺陷 2（初始行只读）**：只有行 key 位于 `editableKeys` 的行才渲染编辑单元格，其余行走列 `render` 显示只读文本。新增行走 `addEditRecord`（useEditableArray:987-991）会自动进入编辑态，初始行不会；原代码的 `actionRender` 又只保留删除按钮（剥掉了行内编辑按钮）→ 初始行永远进不了编辑态。组件测试实证：初始行没有可编辑输入框。

**缺陷 3（取消重开脏数据）**：`Form.useForm()` 实例在弹窗组件里创建，组件本身不随弹窗关闭卸载；`destroyOnHidden` 只销毁 Modal 的 DOM，form store 随实例存续。rc-field-form 字段卸载默认 preserve，重开时字段重新注册、store 旧值保留，`initialValues` 压不过已有值。组件测试实证：取消重开后凭证摘要仍显示已输入文本。

## 3. 修改清单

| 文件 | 变更 |
|---|---|
| `apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx` | 三缺陷修复（见 §4） |
| `apps/web/src/pages/FinanceMock/__tests__/VoucherFormModal.test.tsx` | 新增 6 项组件回归测试 |
| `README.md` | 移除「已知问题：新增分录行清空已填内容」，更新为修复后描述 |

不改动：`voucherColumns.tsx`、宿主契约文件、依赖版本（无新增运行时依赖、无 lockfile 变更）。

## 4. 修复方式（均在 VoucherFormModal.tsx）

1. **弹窗外壳＋会话轮换（修缺陷 3）**：拆出外壳组件与编辑器组件；外壳用 React「props 变化时调整 state」模式在每次 open 由 false 转 true 时递增 session，并以 `key={session}` 重挂载编辑器 → 每次打开都得到全新 form store（未提交输入、借贷互斥的前值引用全部随旧实例销毁）。render 期同步无闪烁。
2. **受控 editableKeys 全量覆盖（修缺陷 1＋2）**：`editable={{ type: 'multiple', editableKeys, onChange }}`，初始 key 集＝初始分录行 id，新增行的 key 由 `editable.onChange` 回传维护 → 所有行恒为编辑态（初始行可直接填写），同时让 §2 缺陷 1 所述的行值同步保护生效（保护集覆盖全部行，已填内容不再被覆盖）。
3. **附带加固**：`recordCreatorProps.record` 生成的行 id 由 `Date.now()` 改为 `Date.now()-序号`（同毫秒连点防 rowKey 撞车）。
4. **测试**：新增组件测试（jsdom＋react-dom/client，零新增依赖）：三缺陷回归＋冒烟＋新建提交为草稿＋编辑草稿往返。

## 5. 完整 diff（`main@85499ec..feat/v4-fix@42bd008`，代码部分）

```diff
diff --git a/README.md b/README.md
index 2fc5f21..c09bd1a 100644
--- a/README.md
+++ b/README.md
@@ -5,8 +5,7 @@ ERP 财务模块的前端演示应用：用演示数据跑通财务工作台与
 ## 当前功能
 
 - **财务工作台**：统计卡片、待审核列表、演示数据重置、备份导出／导入。
-- **凭证管理**：查询、新建／编辑、审核、过账、红冲、导出 Excel。
-- **已知问题**：新建凭证流程存在缺陷（点“新增分录行”会清空已填内容），待后续工作包修复。修复前可用种子凭证体验审核、过账、红冲。
+- **凭证管理**：查询、新建／编辑、审核、过账、红冲、导出 Excel。新建凭证支持多条分录行编辑，已填内容在新增行时保留。
 
 ## 环境要求
 
diff --git a/apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx b/apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx
index 0ac4b4e..767a031 100644
--- a/apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx
+++ b/apps/web/src/pages/FinanceMock/Vouchers/VoucherFormModal.tsx
@@ -7,7 +7,7 @@ import {
 import ProDescriptions from '@/components/ProDescriptions';
 import { App, Form, Modal, Table } from 'antd';
 import dayjs, { Dayjs } from 'dayjs';
-import React, { useEffect, useMemo, useRef } from 'react';
+import React, { useEffect, useMemo, useRef, useState } from 'react';
 import { DEFAULT_PERIOD, roundAmount } from '../constants';
 import { SUBJECT_MAP, subjectLabel } from '../components/MockSubjectSelect';
 import { useDetailModalStyles } from '@/styles/useDetailModalStyles';
@@ -46,10 +46,14 @@ function emptyDraftRows(): VoucherEntryDraft[] {
 }
 
 /**
- * 凭证录入/编辑/查看弹窗。
- * 表单默认值一律写 initialValues（重置基线）；弹窗 destroyOnHidden 保证每次打开重建。
+ * 新建/编辑态编辑器（由外壳按 open 轮换 key 重挂载，form store 每次打开都是全新的）。
+ * EditableProTable 使用受控 editableKeys 全量覆盖所有行：
+ * 1) 初始行也是编辑态，可直接填写（修复初始行只读）；
+ * 2) 点「新增分录行」时，pro-table 的表单值同步保护会保留所有已填行的内容
+ *    （该保护按 editableKeys 过滤；未受控时保护集为空，已填内容会被表格内部旧数据覆盖，
+ *    即「新增分录行清空已填内容」缺陷）。
  */
-const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
+const VoucherFormEditor: React.FC<VoucherFormModalProps> = ({
   open,
   mode,
   voucher,
@@ -57,15 +61,35 @@ const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
   onSuccess,
 }) => {
   const { message } = App.useApp();
-  const { styles } = useDetailModalStyles();
   const [form] = Form.useForm<VoucherFormValues>();
-  const isView = mode === 'view';
+
+  const initialValues: VoucherFormValues = useMemo(() => {
+    if (mode === 'edit' && voucher) {
+      return {
+        period: dayjs(`${voucher.period}-01`),
+        voucherDate: dayjs(voucher.voucherDate),
+        summary: voucher.summary,
+        entries: readonlyEntryDataSource(voucher.entries),
+      };
+    }
+    return {
+      period: dayjs(`${DEFAULT_PERIOD}-01`),
+      voucherDate: dayjs(),
+      summary: '',
+      entries: emptyDraftRows(),
+    };
+  }, [mode, voucher]);
+
+  // 所有分录行恒为编辑态；新增行的 key 由 editable.onChange 回传维护
+  const [editableKeys, setEditableKeys] = useState<React.Key[]>(() =>
+    (initialValues.entries ?? []).map((r) => r.id),
+  );
 
   // 借贷互斥：监听分录变化，后填的一方有效（填借清贷／填贷清借）
   const watchEntries = Form.useWatch('entries', form) as VoucherEntryDraft[] | undefined;
   const prevEntriesRef = useRef<VoucherEntryDraft[]>([]);
   useEffect(() => {
-    if (isView || !open) return;
+    if (!open) return;
     const hasAmount = (v?: number) => v !== undefined && v !== null;
     const cur = watchEntries ?? [];
     const prev = prevEntriesRef.current;
@@ -89,7 +113,7 @@ const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
     if (changed) {
       form.setFieldValue('entries', next);
     }
-  }, [watchEntries, form, isView, open]);
+  }, [watchEntries, form, open]);
 
   const totals = useMemo(() => {
     const rows = watchEntries ?? [];
@@ -104,22 +128,8 @@ const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
     return { debit, credit, balanced: debit === credit && debit > 0 };
   }, [watchEntries]);
 
-  const initialValues: VoucherFormValues = useMemo(() => {
-    if (mode === 'edit' && voucher) {
-      return {
-        period: dayjs(`${voucher.period}-01`),
-        voucherDate: dayjs(voucher.voucherDate),
-        summary: voucher.summary,
-        entries: readonlyEntryDataSource(voucher.entries),
-      };
-    }
-    return {
-      period: dayjs(`${DEFAULT_PERIOD}-01`),
-      voucherDate: dayjs(),
-      summary: '',
-      entries: emptyDraftRows(),
-    };
-  }, [mode, voucher]);
+  // 行 id 序号：Date.now() 同毫秒点两次会撞 rowKey，追加序号保证唯一
+  const rowIdSeqRef = useRef(0);
 
   const handleSubmit = async (values: VoucherFormValues): Promise<boolean> => {
     const rows = values.entries ?? [];
@@ -156,6 +166,96 @@ const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
     return false;
   };
 
+  return (
+    <ModalForm<VoucherFormValues>
+      title={mode === 'edit' ? `编辑凭证 ${voucher?.voucherNo ?? ''}` : '新建凭证'}
+      width={860}
+      open={open}
+      onOpenChange={(next) => {
+        if (!next) onClose();
+      }}
+      form={form}
+      initialValues={initialValues}
+      modalProps={{ destroyOnHidden: true }}
+      onFinish={handleSubmit}
+    >
+      <ProFormText
+        name="summary"
+        label="凭证摘要"
+        width="md"
+        rules={[{ required: true, message: '请输入凭证摘要' }]}
+        fieldProps={{ placeholder: '如：收到客户货款', maxLength: 100 }}
+      />
+      <ProFormDatePicker
+        name="voucherDate"
+        label="凭证日期"
+        width="sm"
+        rules={[{ required: true, message: '请选择凭证日期' }]}
+      />
+      <ProFormDatePicker
+        name="period"
+        label="会计期间"
+        width="sm"
+        fieldProps={{ picker: 'month' }}
+        rules={[{ required: true, message: '请选择会计期间' }]}
+      />
+      <EditableProTable<VoucherEntryDraft>
+        name="entries"
+        rowKey="id"
+        headerTitle="借贷分录"
+        columns={buildEntryColumns()}
+        recordCreatorProps={{
+          newRecordType: 'dataSource',
+          position: 'bottom',
+          record: () => {
+            rowIdSeqRef.current += 1;
+            return { id: `${Date.now()}-${rowIdSeqRef.current}` };
+          },
+          creatorButtonText: '新增分录行',
+        }}
+        editable={{
+          type: 'multiple',
+          editableKeys,
+          onChange: setEditableKeys,
+          actionRender: (_row, _config, defaultDoms) => [defaultDoms.delete],
+        }}
+        scroll={{ x: 'max-content' }}
+        style={{ marginTop: 8 }}
+      />
+      <div style={{ marginTop: 8, display: 'flex', gap: 24, alignItems: 'center' }}>
+        <span>借方合计：{totals.debit.toFixed(2)}</span>
+        <span>贷方合计：{totals.credit.toFixed(2)}</span>
+        {!totals.balanced && (
+          <span style={{ color: 'red' }}>借贷不平衡：合计借方必须等于合计贷方且大于 0</span>
+        )}
+      </div>
+    </ModalForm>
+  );
+};
+
+/**
+ * 凭证录入/编辑/查看弹窗外壳。
+ * 编辑/新建态按 open 的开合轮换给内层编辑器递增 key：每次打开都得到全新的 form store，
+ * 上一次取消/关闭时未提交的输入不会残留（修复取消重开脏数据）。
+ */
+const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
+  open,
+  mode,
+  voucher,
+  onClose,
+  onSuccess,
+}) => {
+  const { styles } = useDetailModalStyles();
+  const isView = mode === 'view';
+
+  // 渲染期同步 open 变化并轮换会话序号（React「props 变化时调整 state」模式，无闪烁）
+  const [session, setSession] = useState(0);
+  const [prevOpen, setPrevOpen] = useState(open);
+  if (open !== prevOpen) {
+    setPrevOpen(open);
+    if (open) setSession((s) => s + 1);
+  }
+
   if (isView && voucher) {
     return (
       <Modal
@@ -232,64 +332,14 @@ const VoucherFormModal: React.FC<VoucherFormModalProps> = ({
   }
 
   return (
-    <ModalForm<VoucherFormValues>
-      title={mode === 'edit' ? `编辑凭证 ${voucher?.voucherNo ?? ''}` : '新建凭证'}
-      width={860}
+    <VoucherFormEditor
+      key={session}
       open={open}
-      onOpenChange={(next) => {
-        if (!next) onClose();
-      }}
-      form={form}
-      initialValues={initialValues}
-      modalProps={{ destroyOnHidden: true }}
-      onFinish={handleSubmit}
-    >
-      <ProFormText
-        name="summary"
-        label="凭证摘要"
-        width="md"
-        rules={[{ required: true, message: '请输入凭证摘要' }]}
-        fieldProps={{ placeholder: '如：收到客户货款', maxLength: 100 }}
-      />
-      <ProFormDatePicker
-        name="voucherDate"
-        label="凭证日期"
-        width="sm"
-        rules={[{ required: true, message: '请选择凭证日期' }]}
-      />
-      <ProFormDatePicker
-        name="period"
-        label="会计期间"
-        width="sm"
-        fieldProps={{ picker: 'month' }}
-        rules={[{ required: true, message: '请选择会计期间' }]}
-      />
-      <EditableProTable<VoucherEntryDraft>
-        name="entries"
-        rowKey="id"
-        headerTitle="借贷分录"
-        columns={buildEntryColumns()}
-        recordCreatorProps={{
-          newRecordType: 'dataSource',
-          position: 'bottom',
-          record: () => ({ id: Date.now() }),
-          creatorButtonText: '新增分录行',
-        }}
-        editable={{
-          type: 'multiple',
-          actionRender: (_row, _config, defaultDoms) => [defaultDoms.delete],
-        }}
-        scroll={{ x: 'max-content' }}
-        style={{ marginTop: 8 }}
-      />
-      <div style={{ marginTop: 8, display: 'flex', gap: 24, alignItems: 'center' }}>
-        <span>借方合计：{totals.debit.toFixed(2)}</span>
-        <span>贷方合计：{totals.credit.toFixed(2)}</span>
-        {!totals.balanced && (
-          <span style={{ color: 'red' }}>借贷不平衡：合计借方必须等于合计贷方且大于 0</span>
-        )}
-      </div>
-    </ModalForm>
+      mode={mode}
+      voucher={voucher}
+      onClose={onClose}
+      onSuccess={onSuccess}
+    />
   );
 };
 
diff --git a/apps/web/src/pages/FinanceMock/__tests__/VoucherFormModal.test.tsx b/apps/web/src/pages/FinanceMock/__tests__/VoucherFormModal.test.tsx
new file mode 100644
index 0000000..d083cc8
--- /dev/null
+++ b/apps/web/src/pages/FinanceMock/__tests__/VoucherFormModal.test.tsx
@@ -0,0 +1,338 @@
+import { App } from 'antd';
+import React, { act } from 'react';
+import { createRoot, Root } from 'react-dom/client';
+import { finMockReset } from '../services/storage';
+import { listVouchers, saveVoucher } from '../services/voucherApi';
+import type { MockVoucher, VoucherInput } from '../services/types';
+import VoucherFormModal from '../Vouchers/VoucherFormModal';
+import type { VoucherFormMode } from '../Vouchers/VoucherFormModal';
+import { SEED_SUBJECTS } from '../constants/seedSubjects';
+
+// 科目下拉在 jsdom 下每个选项渲染代价极高（css-var 主题逐选项全量计算），
+// 测试期间把种子裁剪到两条必需科目，交互路径不变
+const fullSubjects = [...SEED_SUBJECTS];
+const subjectIndex = (code: string) => fullSubjects.findIndex((s) => s.code === code);
+
+// jsdom 没有 MessageChannel，rc-field-form 的 watch 通知需要；
+// 用 setTimeout 宏任务实现（与真实 MessageChannel 的宏任务时序一致），
+// 不引入持久句柄——worker_threads 版会让 jest 收尾挂起，微任务版会打乱 watch 通知时序
+if (typeof globalThis.MessageChannel === 'undefined') {
+  class TimeoutChannel {
+    port1 = {
+      postMessage: () => {
+        setTimeout(() => this.port2.onmessage?.(), 0);
+      },
+      onmessage: null as (() => void) | null,
+    };
+    port2 = { postMessage: () => {}, onmessage: null as (() => void) | null };
+  }
+  (globalThis as any).MessageChannel = TimeoutChannel;
+}
+// jsdom 没有 ResizeObserver，antd Table 需要
+class ResizeObserverMock {
+  observe() {}
+  unobserve() {}
+  disconnect() {}
+}
+if (typeof window.ResizeObserver === 'undefined') {
+  (window as any).ResizeObserver = ResizeObserverMock;
+}
+(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
+
+/* ---------------- 渲染与交互辅助 ---------------- */
+
+/** 模拟父组件持有一份 props，多次 renderCurrent 复用同一个弹窗实例（form store 随实例存续） */
+const modalProps: {
+  open: boolean;
+  mode: VoucherFormMode;
+  voucher?: MockVoucher;
+  onClose: () => void;
+  onSuccess: () => void;
+} = {
+  open: false,
+  mode: 'create',
+  onClose: () => {},
+  onSuccess: () => {},
+};
+
+let container: HTMLDivElement;
+let root: Root;
+
+const renderCurrent = () => {
+  act(() => {
+    root.render(
+      <App>
+        <VoucherFormModal
+          open={modalProps.open}
+          mode={modalProps.mode}
+          voucher={modalProps.voucher}
+          onClose={modalProps.onClose}
+          onSuccess={modalProps.onSuccess}
+        />
+      </App>,
+    );
+  });
+};
+
+const openModal = (mode: VoucherFormMode = 'create', voucher?: MockVoucher) => {
+  modalProps.open = true;
+  modalProps.mode = mode;
+  modalProps.voucher = voucher;
+  renderCurrent();
+};
+
+function qa<T extends Element = HTMLElement>(selector: string): T[] {
+  return [...document.body.querySelectorAll<T>(selector)];
+}
+
+function inputByPlaceholder(placeholder: string, scope: ParentNode = document.body) {
+  return scope.querySelector<HTMLInputElement>(`input[placeholder="${placeholder}"]`);
+}
+
+function click(el: Element) {
+  act(() => {
+    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
+  });
+}
+
+function setInputValue(el: HTMLInputElement, value: string) {
+  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
+  act(() => {
+    setter?.call(el, value);
+    el.dispatchEvent(new Event('input', { bubbles: true }));
+    el.dispatchEvent(new Event('change', { bubbles: true }));
+  });
+}
+
+async function settle(ms = 400) {
+  await act(async () => {
+    await new Promise((r) => {
+      setTimeout(r, ms);
+    });
+  });
+}
+
+/** 行元素列表（排除 measure 行） */
+function entryRows(): HTMLElement[] {
+  return qa('.ant-table-tbody tr.ant-table-row');
+}
+
+/** 新增分录行按钮 */
+function creatorButton() {
+  return qa('button').find((b) => b.textContent?.includes('新增分录行'));
+}
+
+/** 在指定行内选科目：聚焦该行选择器搜索输入→输入编码→回车。
+ *  键盘选择只作用于焦点所在的那个 select（active 项来自其自身列表），
+ *  天然避免「关闭缓慢的旧面板」导致的全局查找误点其他行面板的问题。 */
+async function pickSubject(row: HTMLElement, label: string) {
+  const select = row.querySelector('.ant-select');
+  const input = select?.querySelector<HTMLInputElement>('.ant-select-input');
+  if (!input) {
+    throw new Error('科目选择输入框不存在');
+  }
+  act(() => {
+    input.focus();
+    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
+    setter?.call(input, label);
+    input.dispatchEvent(new Event('input', { bubbles: true }));
+  });
+  await settle(300);
+  act(() => {
+    input.dispatchEvent(
+      new KeyboardEvent('keydown', {
+        key: 'Enter',
+        keyCode: 13,
+        which: 13,
+        bubbles: true,
+        cancelable: true,
+      }),
+    );
+  });
+  await settle(300);
+  // 断言选择确实落在本行
+  expect(row.querySelector('.ant-select')?.textContent).toContain(label);
+}
+
+/** 填一行的分录摘要与借方金额 */
+function fillRow(row: HTMLElement, summary?: string, debit?: string) {
+  if (summary) {
+    const input = inputByPlaceholder('分录摘要', row);
+    if (input) setInputValue(input, summary);
+  }
+  if (debit) {
+    const input = inputByPlaceholder('借方金额', row);
+    if (input) setInputValue(input, debit);
+  }
+}
+
+/** 第一行分录摘要输入框的当前值 */
+function firstRowSummaryValue(): string | undefined {
+  return inputByPlaceholder('分录摘要', entryRows()[0])?.value;
+}
+
+/* ---------------- 用例 ---------------- */
+
+beforeEach(() => {
+  SEED_SUBJECTS.splice(
+    0,
+    SEED_SUBJECTS.length,
+    fullSubjects[subjectIndex('1002')],
+    fullSubjects[subjectIndex('6001')],
+  );
+  finMockReset();
+  container = document.createElement('div');
+  document.body.appendChild(container);
+  root = createRoot(container);
+  modalProps.open = false;
+  modalProps.mode = 'create';
+  modalProps.voucher = undefined;
+  modalProps.onClose = () => {
+    modalProps.open = false;
+    renderCurrent();
+  };
+  modalProps.onSuccess = () => {};
+});
+
+afterEach(() => {
+  SEED_SUBJECTS.splice(0, SEED_SUBJECTS.length, ...fullSubjects);
+  act(() => {
+    root.unmount();
+  });
+  container.remove();
+  document.body.innerHTML = '';
+  jest.restoreAllMocks();
+});
+
+describe('VoucherFormModal 组件测试', () => {
+  it('冒烟：新建弹窗打开后出现表单', async () => {
+    openModal();
+    await settle();
+    expect(document.body.textContent).toContain('新建凭证');
+  });
+
+  it('缺陷2回归：初始分录行可直接编辑（有输入框而非只读展示）', async () => {
+    openModal();
+    await settle();
+    const rows = entryRows();
+    expect(rows.length).toBe(1);
+    // 初始行必须有可编辑输入框；只读形态下只会渲染「—」占位文本
+    expect(inputByPlaceholder('分录摘要', rows[0])).toBeTruthy();
+    expect(inputByPlaceholder('借方金额', rows[0])).toBeTruthy();
+  });
+
+  it('缺陷1回归：新增分录行不清空已填内容', async () => {
+    openModal();
+    await settle();
+    // 先加一行（新增行是当前唯一可填的行），填入内容
+    click(creatorButton()!);
+    await settle();
+    expect(entryRows().length).toBe(2);
+    fillRow(entryRows()[1], '收备用金', '50');
+    // 再加一行：前面行的已填内容必须原样保留
+    click(creatorButton()!);
+    await settle();
+    expect(entryRows().length).toBe(3);
+    expect(inputByPlaceholder('分录摘要', entryRows()[1])?.value).toBe('收备用金');
+    // InputNumber 按 precision 2 展示，做数值比较
+    expect(Number(inputByPlaceholder('借方金额', entryRows()[1])?.value)).toBe(50);
+  });
+
+  it('缺陷3回归：取消重开后表单为干净的初始状态', async () => {
+    openModal();
+    await settle();
+    setInputValue(inputByPlaceholder('如：收到客户货款')!, '脏数据验证');
+    click(creatorButton()!);
+    await settle();
+    fillRow(entryRows()[1], '多余行', '88.88');
+    // 取消关闭
+    const cancelBtn = qa('.ant-modal-footer button').find((b) => !b.className.includes('primary'));
+    click(cancelBtn!);
+    await settle();
+    // 重新打开（同一个弹窗实例）
+    openModal();
+    await settle();
+    const summaryInput = inputByPlaceholder('如：收到客户货款')!;
+    expect(summaryInput.value).toBe('');
+    expect(entryRows().length).toBe(1);
+    expect(firstRowSummaryValue()).toBe('');
+    expect(inputByPlaceholder('借方金额', entryRows()[0])?.value).toBe('');
+  });
+
+  it('新建凭证可提交为草稿（新建流程可用）', async () => {
+    const onSuccess = jest.fn();
+    modalProps.onSuccess = onSuccess;
+    openModal();
+    await settle();
+    setInputValue(inputByPlaceholder('如：收到客户货款')!, '测试收款');
+    fillRow(entryRows()[0], '收银行', '100');
+    await pickSubject(entryRows()[0], '1002 银行存款');
+    click(creatorButton()!);
+    await settle();
+    setInputValue(inputByPlaceholder('贷方金额', entryRows()[1])!, '100');
+    await pickSubject(entryRows()[1], '6001 主营业务收入');
+    const submitBtn = qa('.ant-modal-footer button').find((b) => b.className.includes('primary'));
+    click(submitBtn!);
+    await settle(200);
+    await settle(200);
+    expect(onSuccess).toHaveBeenCalled();
+    const res = await listVouchers();
+    const created = res.data.find((v) => v.summary === '测试收款');
+    expect(created).toBeTruthy();
+    expect(created?.status).toBe('DRAFT');
+    expect(created?.entries).toHaveLength(2);
+    expect(created?.entries[0].subjectCode).toBe('1002');
+    expect(created?.entries[0].debit).toBe(100);
+    expect(created?.entries[1].subjectCode).toBe('6001');
+    expect(created?.entries[1].credit).toBe(100);
+  }, 120000); // 科目下拉打开在 jsdom 下单次约 20s（antd v6 css-var 主题渲染顽疾，与本组件逻辑无关），放宽超时
+
+  it('编辑草稿：回填字段、修改摘要后保存仍为草稿', async () => {
+    const input: VoucherInput = {
+      period: '2026-12',
+      voucherDate: '2026-12-24',
+      summary: '原始摘要',
+      entries: [
+        {
+          id: 'e1',
+          subjectCode: '1002',
+          subjectName: '银行存款',
+          summary: '收银行',
+          debit: 100,
+          credit: 0,
+        },
+        {
+          id: 'e2',
+          subjectCode: '6001',
+          subjectName: '主营业务收入',
+          summary: '确认收入',
+          debit: 0,
+          credit: 100,
+        },
+      ],
+    };
+    const saved = await saveVoucher(input);
+    expect(saved.code).toBe(200);
+    openModal('edit', saved.data);
+    await settle();
+    const summaryInput = inputByPlaceholder('如：收到客户货款')!;
+    expect(summaryInput.value).toBe('原始摘要');
+    expect(firstRowSummaryValue()).toBe('收银行');
+    // 修改摘要后保存
+    setInputValue(summaryInput, '修改后的摘要');
+    const submitBtn = qa('.ant-modal-footer button').find((b) => b.className.includes('primary'));
+    await act(async () => {
+      click(submitBtn!);
+      await new Promise((r) => {
+        setTimeout(r, 100);
+      });
+    });
+    await settle(100);
+    const res = await listVouchers();
+    const updated = res.data.find((v) => v.id === saved.data.id);
+    expect(updated?.summary).toBe('修改后的摘要');
+    expect(updated?.status).toBe('DRAFT');
+    expect(updated?.entries).toHaveLength(2);
+    expect(updated?.entries[0].debit).toBe(100);
+  });
+});
```

## 6. 测试与验证证据

**红→绿（组件测试）**：修复前 6 项用例 5 项失败且失败断言与三缺陷一一对应（初始行无输入框；已填行新增后变空；重开后摘要残留旧值；新建提交被阻断；编辑态初始行只读）。修复后全过。

**全量测试**：`pnpm jest src/pages/FinanceMock src/utils` → **44 passed, 44 total**（原 4 套 38 项无回归＋新增 6 项；连续两次运行全绿）。

**类型检查**：`pnpm tsc` → 0 错误。
**Lint**：eslint 改动文件 0 problems；prettier --check 通过。
**构建**：`pnpm build` → 成功（apps/web/dist/）。
**泄露闸**：§4.1 四条原始 grep＋全历史 grep＋作者身份＋边界 lint，与已登记误报形态一致（lockfile 3 处）；结构化扫描 tree/history/dist 全部 0 untriaged，退出码 0。

**新建→草稿→审核→过账全链**：审核/过账/红冲与草稿更新等状态机链路由既有服务层测试覆盖（`voucherApi.test.ts`：DRAFT→APPROVED→POSTED 全链、草稿可整体更新等 14 项，本次无回归）；组件层本次补齐「新建提交为草稿」「编辑草稿回填并保存」两项弹窗链路。页面级整链实测（含 V1 观感类条目）按页面验证流程另行执行。

## 7. 验收对照

| 验收要求 | 结果 |
|---|---|
| 新增分录行不丢失已填内容 | ✅ 组件测试实证（缺陷 1 回归用例） |
| 初始分录行可编辑 | ✅ 组件测试实证（缺陷 2 回归用例） |
| 取消重开数据干净 | ✅ 组件测试实证（缺陷 3 回归用例） |
| 新建→草稿链路及编辑草稿回归 | ✅ 组件测试实证（新建提交为草稿／编辑草稿往返）＋服务层全链测试无回归 |
| 补充缺陷组件测试 | ✅ 新增 6 项（含红态证据） |
| 原有 38 项测试无回归 | ✅ 44/44（38＋6） |
| TypeScript 检查通过 | ✅ 0 错误 |
| 不升级 pro-components／不加运行时依赖 | ✅ 依赖与 lockfile 零变更 |

## 8. 遗留问题与备注

1. **测试环境性能备注**：jsdom 下 antd v6 选择器下拉面板打开单次约 20s（css-var 主题逐面板全量计算，与本组件逻辑无关，真实浏览器无此现象）。「新建凭证可提交为草稿」用例因需两次打开科目下拉，jest 超时显式放宽到 120s。
2. **测试辅助 polyfill**：测试文件为 jsdom 补 MessageChannel（setTimeout 宏任务版，与真实实现的宏任务时序一致且不遗留句柄）与 ResizeObserver。
3. **页面验证**：本报告为静态代码与组件级验证；页面整链手感（观感、焦点流转、真实输入）建议按页面验证流程另行执行。
4. **共享目录同步**：本次改动全部位于共享前缀 `apps/web/src/pages/FinanceMock/` 内，后续按既有 Git Subtree 双向同步规程出站。
5. 借贷互斥交互、红冲等既有行为本次未触碰（相关单测无回归）。

## 9. 审查基线说明

- 代码审查基点：`main@85499ec`；代码唯一提交：`42bd008`（§5 的 diff 即该提交相对基点的全部代码变更）。
- 本报告提交后，**唯一审查基线＝分支尖 commit SHA**（在交付说明中给出）；该基线相对 `42bd008` 仅多一个 docs 提交（本报告文件），不改任何代码。
