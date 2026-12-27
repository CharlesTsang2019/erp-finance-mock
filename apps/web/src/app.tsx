import type { RequestConfig, RunTimeLayoutConfig } from '@umijs/max';
import { history } from '@umijs/max';
import { App, Button } from 'antd';
import React from 'react';
import defaultSettings from '../config/defaultSettings';
import { SESSION_KEY } from '@/constants/session';
import { errorConfig } from './requestErrorConfig';

export async function getInitialState(): Promise<{ user: string | null }> {
  return { user: localStorage.getItem(SESSION_KEY) };
}

export function rootContainer(container: React.ReactNode) {
  return <App>{container}</App>;
}

/** 请求运行时配置：拦截器是全仓唯一的成功判定点，页面不再自行判 code */
export const request: RequestConfig = { ...errorConfig };

export const layout: RunTimeLayoutConfig = ({ setInitialState }) => ({
  ...defaultSettings,
  logo: false,
  title: 'ERP Finance Mock',
  menu: { locale: false },
  // 头部动作区只能用 actionsRender：锁定的 pro-components 3.1.15-2 不实现 rightContentRender
  // （umi 的运行时类型里有这个属性名，但布局组件会静默忽略，类型检查发现不了）
  actionsRender: () => (
    <Button
      type="link"
      onClick={() => {
        localStorage.removeItem(SESSION_KEY);
        setInitialState({ user: null });
        history.push('/user/login');
      }}
    >
      退出登录
    </Button>
  ),
  onPageChange: () => {
    if (!localStorage.getItem(SESSION_KEY) && history.location.pathname !== '/user/login') {
      history.push('/user/login');
    }
  },
});
