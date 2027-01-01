import { App } from 'antd';
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { finMockReset } from '../services/storage';
import { listVouchers, saveVoucher } from '../services/voucherApi';
import type { MockVoucher, VoucherInput } from '../services/types';
import VoucherFormModal from '../Vouchers/VoucherFormModal';
import type { VoucherFormMode } from '../Vouchers/VoucherFormModal';
import { SEED_SUBJECTS } from '../mock-data/seeds/seedSubjects';

// 科目下拉在 jsdom 下每个选项渲染代价极高（css-var 主题逐选项全量计算），
// 测试期间把种子裁剪到两条必需科目，交互路径不变
const fullSubjects = [...SEED_SUBJECTS];
const subjectIndex = (code: string) => fullSubjects.findIndex((s) => s.code === code);

// jsdom 没有 MessageChannel，rc-field-form 的 watch 通知需要；
// 用 setTimeout 宏任务实现（与真实 MessageChannel 的宏任务时序一致），
// 不引入持久句柄——worker_threads 版会让 jest 收尾挂起，微任务版会打乱 watch 通知时序
if (typeof globalThis.MessageChannel === 'undefined') {
  class TimeoutChannel {
    port1 = {
      postMessage: () => {
        setTimeout(() => this.port2.onmessage?.(), 0);
      },
      onmessage: null as (() => void) | null,
    };
    port2 = { postMessage: () => {}, onmessage: null as (() => void) | null };
  }
  (globalThis as any).MessageChannel = TimeoutChannel;
}
// jsdom 没有 ResizeObserver，antd Table 需要
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof window.ResizeObserver === 'undefined') {
  (window as any).ResizeObserver = ResizeObserverMock;
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

/* ---------------- 渲染与交互辅助 ---------------- */

/** 模拟父组件持有一份 props，多次 renderCurrent 复用同一个弹窗实例（form store 随实例存续） */
const modalProps: {
  open: boolean;
  mode: VoucherFormMode;
  voucher?: MockVoucher;
  onClose: () => void;
  onSuccess: () => void;
} = {
  open: false,
  mode: 'create',
  onClose: () => {},
  onSuccess: () => {},
};

let container: HTMLDivElement;
let root: Root;

const renderCurrent = () => {
  act(() => {
    root.render(
      <App>
        <VoucherFormModal
          open={modalProps.open}
          mode={modalProps.mode}
          voucher={modalProps.voucher}
          onClose={modalProps.onClose}
          onSuccess={modalProps.onSuccess}
        />
      </App>,
    );
  });
};

const openModal = (mode: VoucherFormMode = 'create', voucher?: MockVoucher) => {
  modalProps.open = true;
  modalProps.mode = mode;
  modalProps.voucher = voucher;
  renderCurrent();
};

function qa<T extends Element = HTMLElement>(selector: string): T[] {
  return [...document.body.querySelectorAll<T>(selector)];
}

function inputByPlaceholder(placeholder: string, scope: ParentNode = document.body) {
  return scope.querySelector<HTMLInputElement>(`input[placeholder="${placeholder}"]`);
}

function click(el: Element) {
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function setInputValue(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  act(() => {
    setter?.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

async function settle(ms = 400) {
  await act(async () => {
    await new Promise((r) => {
      setTimeout(r, ms);
    });
  });
}

/** 行元素列表（排除 measure 行） */
function entryRows(): HTMLElement[] {
  return qa('.ant-table-tbody tr.ant-table-row');
}

/** 新增分录行按钮 */
function creatorButton() {
  return qa('button').find((b) => b.textContent?.includes('新增分录行'));
}

/** 在指定行内选科目：聚焦该行选择器搜索输入→输入编码→回车。
 *  键盘选择只作用于焦点所在的那个 select（active 项来自其自身列表），
 *  天然避免「关闭缓慢的旧面板」导致的全局查找误点其他行面板的问题。 */
async function pickSubject(row: HTMLElement, label: string) {
  const select = row.querySelector('.ant-select');
  const input = select?.querySelector<HTMLInputElement>('.ant-select-input');
  if (!input) {
    throw new Error('科目选择输入框不存在');
  }
  act(() => {
    input.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, label);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await settle(300);
  act(() => {
    input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await settle(300);
  // 断言选择确实落在本行
  expect(row.querySelector('.ant-select')?.textContent).toContain(label);
}

/** 填一行的分录摘要与借方金额 */
function fillRow(row: HTMLElement, summary?: string, debit?: string) {
  if (summary) {
    const input = inputByPlaceholder('分录摘要', row);
    if (input) setInputValue(input, summary);
  }
  if (debit) {
    const input = inputByPlaceholder('借方金额', row);
    if (input) setInputValue(input, debit);
  }
}

/** 第一行分录摘要输入框的当前值 */
function firstRowSummaryValue(): string | undefined {
  return inputByPlaceholder('分录摘要', entryRows()[0])?.value;
}

/* ---------------- 用例 ---------------- */

beforeEach(() => {
  SEED_SUBJECTS.splice(
    0,
    SEED_SUBJECTS.length,
    fullSubjects[subjectIndex('1001')],
    fullSubjects[subjectIndex('6001')],
  );
  finMockReset();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  modalProps.open = false;
  modalProps.mode = 'create';
  modalProps.voucher = undefined;
  modalProps.onClose = () => {
    modalProps.open = false;
    renderCurrent();
  };
  modalProps.onSuccess = () => {};
});

afterEach(() => {
  SEED_SUBJECTS.splice(0, SEED_SUBJECTS.length, ...fullSubjects);
  act(() => {
    root.unmount();
  });
  container.remove();
  document.body.innerHTML = '';
  jest.restoreAllMocks();
});

describe('VoucherFormModal 组件测试', () => {
  it('冒烟：新建弹窗打开后出现表单', async () => {
    openModal();
    await settle();
    expect(document.body.textContent).toContain('新建凭证');
  });

  it('缺陷2回归：初始分录行可直接编辑（有输入框而非只读展示）', async () => {
    openModal();
    await settle();
    const rows = entryRows();
    expect(rows.length).toBe(1);
    // 初始行必须有可编辑输入框；只读形态下只会渲染「—」占位文本
    expect(inputByPlaceholder('分录摘要', rows[0])).toBeTruthy();
    expect(inputByPlaceholder('借方金额', rows[0])).toBeTruthy();
  });

  it('缺陷1回归：新增分录行不清空已填内容', async () => {
    openModal();
    await settle();
    // 先加一行（新增行是当前唯一可填的行），填入内容
    click(creatorButton()!);
    await settle();
    expect(entryRows().length).toBe(2);
    fillRow(entryRows()[1], '收备用金', '50');
    // 再加一行：前面行的已填内容必须原样保留
    click(creatorButton()!);
    await settle();
    expect(entryRows().length).toBe(3);
    expect(inputByPlaceholder('分录摘要', entryRows()[1])?.value).toBe('收备用金');
    // InputNumber 按 precision 2 展示，做数值比较
    expect(Number(inputByPlaceholder('借方金额', entryRows()[1])?.value)).toBe(50);
  });

  it('缺陷3回归：取消重开后表单为干净的初始状态', async () => {
    openModal();
    await settle();
    setInputValue(inputByPlaceholder('如：收到客户货款')!, '脏数据验证');
    click(creatorButton()!);
    await settle();
    fillRow(entryRows()[1], '多余行', '88.88');
    // 取消关闭
    const cancelBtn = qa('.ant-modal-footer button').find((b) => !b.className.includes('primary'));
    click(cancelBtn!);
    await settle();
    // 重新打开（同一个弹窗实例）
    openModal();
    await settle();
    const summaryInput = inputByPlaceholder('如：收到客户货款')!;
    expect(summaryInput.value).toBe('');
    expect(entryRows().length).toBe(1);
    expect(firstRowSummaryValue()).toBe('');
    expect(inputByPlaceholder('借方金额', entryRows()[0])?.value).toBe('');
  });

  it('新建凭证可提交为草稿（新建流程可用）', async () => {
    const onSuccess = jest.fn();
    modalProps.onSuccess = onSuccess;
    openModal();
    await settle();
    setInputValue(inputByPlaceholder('如：收到客户货款')!, '测试收款');
    fillRow(entryRows()[0], '收银行', '100');
    await pickSubject(entryRows()[0], '1001 库存现金');
    click(creatorButton()!);
    await settle();
    setInputValue(inputByPlaceholder('贷方金额', entryRows()[1])!, '100');
    await pickSubject(entryRows()[1], '6001 主营业务收入');
    const submitBtn = qa('.ant-modal-footer button').find((b) => b.className.includes('primary'));
    click(submitBtn!);
    await settle(200);
    await settle(200);
    expect(onSuccess).toHaveBeenCalled();
    const res = await listVouchers();
    const created = res.data.find((v) => v.summary === '测试收款');
    expect(created).toBeTruthy();
    expect(created?.status).toBe('DRAFT');
    expect(created?.entries).toHaveLength(2);
    expect(created?.entries[0].subjectCode).toBe('1001');
    expect(created?.entries[0].debit).toBe(100);
    expect(created?.entries[1].subjectCode).toBe('6001');
    expect(created?.entries[1].credit).toBe(100);
  }, 120000); // 科目下拉打开在 jsdom 下单次约 20s（antd v6 css-var 主题渲染顽疾，与本组件逻辑无关），放宽超时

  it('编辑草稿：回填字段、修改摘要后保存仍为草稿', async () => {
    const input: VoucherInput = {
      period: '2026-12',
      voucherDate: '2026-12-24',
      summary: '原始摘要',
      entries: [
        {
          id: 'e1',
          subjectCode: '1001',
          subjectName: '库存现金',
          summary: '收银行',
          debit: 100,
          credit: 0,
        },
        {
          id: 'e2',
          subjectCode: '6001',
          subjectName: '主营业务收入',
          summary: '确认收入',
          debit: 0,
          credit: 100,
        },
      ],
    };
    const saved = await saveVoucher(input);
    expect(saved.code).toBe(200);
    openModal('edit', saved.data);
    await settle();
    const summaryInput = inputByPlaceholder('如：收到客户货款')!;
    expect(summaryInput.value).toBe('原始摘要');
    expect(firstRowSummaryValue()).toBe('收银行');
    // 修改摘要后保存
    setInputValue(summaryInput, '修改后的摘要');
    const submitBtn = qa('.ant-modal-footer button').find((b) => b.className.includes('primary'));
    await act(async () => {
      click(submitBtn!);
      await new Promise((r) => {
        setTimeout(r, 100);
      });
    });
    await settle(100);
    const res = await listVouchers();
    const updated = res.data.find((v) => v.id === saved.data.id);
    expect(updated?.summary).toBe('修改后的摘要');
    expect(updated?.status).toBe('DRAFT');
    expect(updated?.entries).toHaveLength(2);
    expect(updated?.entries[0].debit).toBe(100);
  });
});
