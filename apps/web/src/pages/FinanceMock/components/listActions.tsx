import { Button, Popconfirm } from 'antd';
import React from 'react';

interface ActionButtonProps {
  readonly label: React.ReactNode;
  readonly onClick?: () => void;
  readonly danger?: boolean;
}

/** 行内操作按钮（原生 button；PR #17 审查后以 Button 替代无 href 的 <a>，满足键盘可访问性） */
export function LinkActionButton({
  label,
  onClick,
  danger,
}: ActionButtonProps): React.ReactElement {
  return (
    <Button type="link" danger={danger} size="small" style={{ padding: 0 }} onClick={onClick}>
      {label}
    </Button>
  );
}

interface ConfirmActionButtonProps {
  /** 确认弹窗文案 */
  readonly title: React.ReactNode;
  readonly label: React.ReactNode;
  readonly onConfirm: () => void;
  readonly danger?: boolean;
}

/** 带确认弹窗的行内操作按钮（Popconfirm＋原生 button，列表页操作列通用） */
export function ConfirmActionButton({
  title,
  label,
  onConfirm,
  danger,
}: ConfirmActionButtonProps): React.ReactElement {
  return (
    <Popconfirm title={title} onConfirm={onConfirm}>
      <LinkActionButton label={label} danger={danger} />
    </Popconfirm>
  );
}
