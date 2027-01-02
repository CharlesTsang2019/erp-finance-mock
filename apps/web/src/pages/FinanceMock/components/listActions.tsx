import { Button, Popconfirm } from 'antd';
import React from 'react';

/** antd Button 的 ref 类型（HTMLAnchorElement | HTMLButtonElement；无 href 时运行时指向原生 button） */
export type ActionButtonRef = React.ComponentRef<typeof Button>;

interface ActionButtonProps {
  readonly label: React.ReactNode;
  readonly onClick?: () => void;
  readonly danger?: boolean;
  /** 在途禁用（防重复提交：动作进行中置 true） */
  readonly disabled?: boolean;
}

/**
 * 行内操作按钮（原生 button；PR #17 审查后以 Button 替代无 href 的 <a>，满足键盘可访问性）。
 * 用 forwardRef：被 Popconfirm 直接包裹时 rc-trigger 会在子节点挂 ref，函数组件不转发会报
 * 「Function components cannot be given refs」。ref 指向 antd Button 转发的原生节点
 */
export const LinkActionButton = React.forwardRef<ActionButtonRef, ActionButtonProps>(
  function LinkActionButton({ label, onClick, danger, disabled }, ref) {
    return (
      <Button
        ref={ref}
        type="link"
        danger={danger}
        size="small"
        style={{ padding: 0 }}
        onClick={onClick}
        disabled={disabled}
      >
        {label}
      </Button>
    );
  },
);

interface ConfirmActionButtonProps {
  /** 确认弹窗文案 */
  readonly title: React.ReactNode;
  readonly label: React.ReactNode;
  readonly onConfirm: () => void;
  readonly danger?: boolean;
  /** 在途禁用（防重复提交：动作进行中置 true） */
  readonly disabled?: boolean;
}

/** 带确认弹窗的行内操作按钮（Popconfirm＋原生 button，列表页操作列通用）；ref 透传到内层按钮 */
export const ConfirmActionButton = React.forwardRef<ActionButtonRef, ConfirmActionButtonProps>(
  function ConfirmActionButton({ title, label, onConfirm, danger, disabled }, ref) {
    return (
      <Popconfirm title={title} onConfirm={onConfirm}>
        <LinkActionButton ref={ref} label={label} danger={danger} disabled={disabled} />
      </Popconfirm>
    );
  },
);
