import { App } from 'antd';
import * as ReactNS from 'react';
import { createRoot } from 'react-dom/client';
import { createVoucher, updateVoucher } from '@/services/finance/voucher';
import { DEFAULT_PERIOD } from '../constants';
import VoucherFormModal from '../Vouchers/VoucherFormModal';
import { SEED_SUBJECTS } from '../mock-data/seeds/seedSubjects';

// 页面只经生成 Service 取数：这里整体替身，不触达请求层（resolve＝成功，reject＝业务失败）
jest.mock('@/services/finance/voucher', () => ({
  createVoucher: jest.fn(),
  updateVoucher: jest.fn(),
}));

const createVoucherMock = jest.mocked(createVoucher);
const updateVoucherMock = jest.mocked(updateVoucher);

// 含 jest.mock 的文件会先过一遍不做 TS 剥离的 Babel 提升，两条约束随之而来：
// ① 类型标注里不得出现任何导入绑定（import type 也不行），只能用全局类型（FinanceAPI.*）或由本地函数推导；
// ② 导入绑定会被改名而 JSX 留给 esbuild 按经典运行时编译，须另留一个名为 React 的本地绑定
const React = ReactNS;
const { act } = ReactNS;

type VoucherFormMode = 'create' | 'edit' | 'view';
const mount = (el: HTMLElement) => createRoot(el);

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

/* ---------------- 夹具 ---------------- */

/** 最小草稿凭证（编辑态回填用；两条分录的科目即裁剪后种子的 1001／6001） */
const draftVoucher: FinanceAPI.Voucher = {
  id: 'v-1',
  voucherNo: '记-0001',
  period: '2026-12',
  voucherDate: '2026-12-24',
  status: 'DRAFT',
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
  createdAt: '2026-12-24 10:00:00',
  updatedAt: '2026-12-24 10:00:00',
};

/** 成功信封：创建成功 code 201，其余 200 */
function okResult(voucher: FinanceAPI.Voucher, code = 200): FinanceAPI.VoucherResult {
  return { code, message: 'ok', data: voucher };
}

/* ---------------- 渲染与交互辅助 ---------------- */

/** 模拟父组件持有一份 props，多次 renderCurrent 复用同一个弹窗实例（form store 随实例存续） */
const modalProps: {
  open: boolean;
  mode: VoucherFormMode;
  voucher?: FinanceAPI.Voucher;
  subjects: FinanceAPI.Subject[];
  onClose: () => void;
  onSuccess: () => void;
} = {
  open: false,
  mode: 'create',
  subjects: SEED_SUBJECTS,
  onClose: () => {},
  onSuccess: () => {},
};

let container: HTMLDivElement;
let root: ReturnType<typeof mount>;

const renderCurrent = () => {
  act(() => {
    root.render(
      <App>
        <VoucherFormModal
          open={modalProps.open}
          mode={modalProps.mode}
          voucher={modalProps.voucher}
          subjects={modalProps.subjects}
          onClose={modalProps.onClose}
          onSuccess={modalProps.onSuccess}
        />
      </App>,
    );
  });
};

const openModal = (mode: VoucherFormMode = 'create', voucher?: FinanceAPI.Voucher) => {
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

/** 弹窗底部主按钮（保存） */
function submitButton(): HTMLElement {
  return qa('.ant-modal-footer button').find((b) => b.className.includes('primary'))!;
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

/** 按新建流程填一张可提交的凭证：摘要＋两条分录（借 1001／贷 6001，各 100） */
async function fillValidVoucher(summary: string) {
  setInputValue(inputByPlaceholder('如：收到客户货款')!, summary);
  fillRow(entryRows()[0], '收银行', '100');
  await pickSubject(entryRows()[0], '1001 库存现金');
  click(creatorButton()!);
  await settle();
  setInputValue(inputByPlaceholder('贷方金额', entryRows()[1])!, '100');
  await pickSubject(entryRows()[1], '6001 主营业务收入');
}

/* ---------------- 用例 ---------------- */

beforeEach(() => {
  SEED_SUBJECTS.splice(
    0,
    SEED_SUBJECTS.length,
    fullSubjects[subjectIndex('1001')],
    fullSubjects[subjectIndex('6001')],
  );
  createVoucherMock.mockReset();
  updateVoucherMock.mockReset();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = mount(container);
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
    createVoucherMock.mockResolvedValue(okResult(draftVoucher, 201));
    openModal();
    await settle();
    await fillValidVoucher('测试收款');
    click(submitButton());
    await settle(200);
    expect(createVoucherMock).toHaveBeenCalledTimes(1);
    const body = createVoucherMock.mock.calls[0][0];
    expect(body.period).toBe(DEFAULT_PERIOD);
    expect(body.voucherDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(body.summary).toBe('测试收款');
    expect(body.entries).toHaveLength(2);
    expect(body.entries[0]).toMatchObject({
      subjectCode: '1001',
      subjectName: '库存现金',
      summary: '收银行',
      debit: 100,
      credit: 0,
    });
    expect(body.entries[1]).toMatchObject({
      subjectCode: '6001',
      subjectName: '主营业务收入',
      debit: 0,
      credit: 100,
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  }, 120000); // 科目下拉打开在 jsdom 下单次约 20s（antd v6 css-var 主题渲染顽疾，与本组件逻辑无关），放宽超时

  it('编辑草稿：回填字段、修改摘要后保存仍为草稿', async () => {
    updateVoucherMock.mockResolvedValue(okResult(draftVoucher));
    openModal('edit', draftVoucher);
    await settle();
    const summaryInput = inputByPlaceholder('如：收到客户货款')!;
    expect(summaryInput.value).toBe('原始摘要');
    expect(firstRowSummaryValue()).toBe('收银行');
    // 修改摘要后保存
    setInputValue(summaryInput, '修改后的摘要');
    click(submitButton());
    await settle(200);
    expect(updateVoucherMock).toHaveBeenCalledTimes(1);
    const body = updateVoucherMock.mock.calls[0][1];
    expect(body.summary).toBe('修改后的摘要');
    expect(body.period).toBe('2026-12');
    expect(body.entries).toHaveLength(2);
    expect(body.entries[0].debit).toBe(100);
  });

  it('保存连点两次只提交一次（ActionGuard 短路）', async () => {
    let resolveSave: (value: FinanceAPI.VoucherResult) => void = () => {};
    createVoucherMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );
    const onSuccess = jest.fn();
    modalProps.onSuccess = onSuccess;
    openModal();
    await settle();
    await fillValidVoucher('连点验证');
    click(submitButton());
    click(submitButton());
    await settle(200);
    expect(createVoucherMock).toHaveBeenCalledTimes(1);
    resolveSave(okResult(draftVoucher, 201));
    await settle(200);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  }, 120000);

  it('创建成功（信封 code 201）走成功分支：onSuccess、onClose 各一次', async () => {
    createVoucherMock.mockResolvedValue(okResult(draftVoucher, 201));
    const onSuccess = jest.fn();
    const onClose = jest.fn();
    modalProps.onSuccess = onSuccess;
    modalProps.onClose = onClose;
    openModal();
    await settle();
    await fillValidVoucher('成功分支');
    click(submitButton());
    await settle(200);
    expect(createVoucherMock).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  }, 120000);

  it('创建失败（reject）保持弹窗：onSuccess、onClose 均未调用', async () => {
    createVoucherMock.mockRejectedValue(new Error('借贷不平衡'));
    const onSuccess = jest.fn();
    const onClose = jest.fn();
    modalProps.onSuccess = onSuccess;
    modalProps.onClose = onClose;
    openModal();
    await settle();
    await fillValidVoucher('失败分支');
    click(submitButton());
    await settle(200);
    expect(createVoucherMock).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    // 弹窗仍在（表单还渲染着）
    expect(inputByPlaceholder('如：收到客户货款')).toBeTruthy();
  }, 120000);

  it('编辑态调用 updateVoucher({ id }, body) 而非 createVoucher', async () => {
    updateVoucherMock.mockResolvedValue(okResult(draftVoucher));
    openModal('edit', draftVoucher);
    await settle();
    click(submitButton());
    await settle(200);
    expect(updateVoucherMock).toHaveBeenCalledTimes(1);
    const [params, body] = updateVoucherMock.mock.calls[0];
    expect(params).toEqual({ id: 'v-1' });
    expect(body).toEqual({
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
    });
    expect(createVoucherMock).not.toHaveBeenCalled();
  });
});
