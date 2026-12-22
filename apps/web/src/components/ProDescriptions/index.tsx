import React, { useMemo } from 'react';
import { ProDescriptions as OriginalProDescriptions } from '@ant-design/pro-components';

/**
 * 兼容性包装组件
 *
 * ## 背景
 * `@ant-design/pro-components` v3.x（对应 antd v6）移除了 `ProDescriptions.Item` 静态属性，
 * 仅支持通过 `columns` prop 配置描述项。
 * 详见 antd v6 Descriptions 文档：`<Descriptions.Item>` JSX children 已废弃（≥5.8.0），
 * 推荐使用 `items` / `columns` 数组写法。
 *
 * 本组件在保留 `ProDescriptions.Item` JSX 写法的同时，内部自动将其转换为 `columns` 数组，
 * 从而让现有代码无需大规模重构即可在新版本下正常工作。
 *
 * ## 用法
 * ```tsx
 * // 只需把 import 来源从 '@ant-design/pro-components' 改为 '@/components/ProDescriptions'
 * import ProDescriptions from '@/components/ProDescriptions';
 *
 * // JSX 写法保持不变
 * <ProDescriptions column={1} dataSource={data}>
 *   <ProDescriptions.Item label="名称" dataIndex="name" />
 *   <ProDescriptions.Item label="日期" dataIndex="date" valueType="date" />
 * </ProDescriptions>
 * ```
 */

// 标记 symbol，用于运行时识别 .Item 子元素
const ITEM_SYMBOL = Symbol('ProDescriptions.Item');

/** ProDescriptions.Item 兼容 props */
interface CompatItemProps {
  label?: React.ReactNode;
  dataIndex?: string | string[];
  valueType?: string;
  span?: number | string;
  valueEnum?: any;
  render?: (text: React.ReactNode, entity: any, index: number, action: any) => React.ReactNode;
  renderText?: (text: any, row: any, index: number, action: any) => React.ReactNode;
  tooltip?: React.ReactNode;
  ellipsis?: boolean;
  copyable?: any;
  children?: React.ReactNode;
  [key: string]: any;
}

const ProDescriptionsItem: React.FC<CompatItemProps> & {
  __isProDescriptionsItem?: boolean;
} = () => null;
ProDescriptionsItem.__isProDescriptionsItem = true;

/**
 * 递归展平 Fragment（含 <></>）收集所有后代元素。
 * 必要性：React.Children.toArray 不展开 Fragment，条件块 {cond && (<>...</>)} 里的
 * Item 会被外层"只认直接子元素"的过滤逻辑丢弃，导致整块描述项静默消失。
 */
function flattenChildren(nodes: React.ReactNode): React.ReactElement[] {
  const result: React.ReactElement[] = [];
  React.Children.toArray(nodes).forEach((child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      result.push(...flattenChildren((child.props as { children?: React.ReactNode }).children));
      return;
    }
    result.push(child);
  });
  return result;
}

/**
 * 将 React children（ProDescriptions.Item 列表）提取为 columns 数组
 */
function extractColumnsFromChildren(children: React.ReactNode): {
  columns: any[] | null;
  hasItems: boolean;
} {
  const childArray = flattenChildren(children).filter(
    (child): child is React.ReactElement =>
      React.isValidElement(child) &&
      ((child.type as any)?.__isProDescriptionsItem === true ||
        (child.type as any)?.displayName === 'ProDescriptions.Item'),
  );

  if (childArray.length === 0) {
    return { columns: null, hasItems: false };
  }

  const columns = childArray.map((child) => {
    const {
      label,
      dataIndex,
      valueType,
      span,
      valueEnum,
      render,
      renderText,
      tooltip,
      ellipsis,
      copyable,
      children: itemChildren,
      ...rest
    } = child.props as CompatItemProps;

    // 构建列定义
    // 注意：columns 使用 title 而非 label（schemaToDescriptionsItem 优先读 title）
    const column: any = {
      title: label,
      dataIndex,
      valueType,
      span,
      valueEnum,
      tooltip,
      ellipsis,
      copyable,
      ...rest,
    };

    // 重要：schemaToDescriptionsItem 内部会解构 render 但不使用它（仅 renderText 被调用）。
    // 因此必须将 render 转换为 renderText 才能生效。
    if (renderText) {
      column.renderText = renderText;
    } else if (render) {
      // 将 render 转换为 renderText（第一个参数在两种签名中都是值）
      column.renderText = (text: any, row: any, index: number, action: any) =>
        (render as any)(text, row, index, action);
    }

    // 如果 Item 有 children 内容（非 dataIndex 自动取值），则通过 renderText 返回
    if (itemChildren !== undefined && itemChildren !== null && !renderText && !render) {
      column.renderText = () => itemChildren;
      if (!dataIndex) {
        column.dataIndex = undefined;
      }
    }

    // 清理 undefined 值
    Object.keys(column).forEach((key) => {
      if (column[key] === undefined) {
        delete column[key];
      }
    });

    return column;
  });

  return { columns, hasItems: true };
}

/**
 * 兼容包装的 ProDescriptions 组件
 * 接受 .Item 子元素并自动转换为 columns
 */
const ProDescriptions = ((props: any) => {
  const { children, columns: explicitColumns, ...rest } = props;

  // 从 JSX children 提取 columns
  const { columns: childColumns, hasItems } = useMemo(
    () => extractColumnsFromChildren(children),
    [children],
  );

  // 优先使用显式 columns prop，其次使用从 children 提取的 columns
  const finalColumns = explicitColumns || childColumns;

  if (hasItems || finalColumns) {
    return React.createElement(OriginalProDescriptions as any, {
      ...rest,
      columns: finalColumns ?? undefined,
    });
  }

  // 无 .Item children 时直接透传
  return React.createElement(OriginalProDescriptions as any, props);
}) as any;

ProDescriptions.Item = ProDescriptionsItem;

export default ProDescriptions;
export { ProDescriptions };
