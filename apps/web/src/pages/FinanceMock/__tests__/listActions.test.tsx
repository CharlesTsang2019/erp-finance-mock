import React from 'react';
import { createRoot } from 'react-dom/client';
import type { ActionButtonRef } from '../components/listActions';
import { ConfirmActionButton, LinkActionButton } from '../components/listActions';

// 纯组件单测：不 jest.mock、不点弹层，只验 disabled 透传与 ref 转发
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const { act } = React;

const mount = (ui: React.ReactElement) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(ui);
  });
  return {
    container,
    button: container.querySelector('button') as HTMLButtonElement,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
};

const click = (el: Element) =>
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

// antd 会给两字中文按钮文案中间插空格，比较前去掉空白
const textOf = (el: Element) => (el.textContent ?? '').replace(/\s/g, '');

describe('listActions', () => {
  it('LinkActionButton 渲染文案，点击触发 onClick', () => {
    const onClick = jest.fn();
    const { button, unmount } = mount(<LinkActionButton label="编辑" onClick={onClick} />);
    expect(textOf(button)).toBe('编辑');
    click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('LinkActionButton 把 disabled 透传给原生 button', () => {
    const { button, unmount } = mount(<LinkActionButton label="审核" disabled />);
    expect(button.disabled).toBe(true);
    unmount();
  });

  it('LinkActionButton 转发 ref，指向原生 button', () => {
    const ref = React.createRef<ActionButtonRef>();
    const { button, unmount } = mount(<LinkActionButton label="查看" ref={ref} />);
    expect(ref.current).toBe(button);
    unmount();
  });

  it('ConfirmActionButton 把 disabled 透传给内层按钮，ref 也指向内层原生 button', () => {
    const ref = React.createRef<ActionButtonRef>();
    const { button, unmount } = mount(
      <ConfirmActionButton
        title="确认删除？"
        label="删除"
        onConfirm={jest.fn()}
        danger
        disabled
        ref={ref}
      />,
    );
    expect(button.disabled).toBe(true);
    expect(ref.current).toBe(button);
    unmount();
  });
});
