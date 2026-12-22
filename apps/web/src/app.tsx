import type { RunTimeLayoutConfig } from '@umijs/max';
import { history } from '@umijs/max';
import { App, Button } from 'antd';
import React from 'react';
import defaultSettings from '../config/defaultSettings';
import { SESSION_KEY } from '@/constants/session';

export async function getInitialState(): Promise<{ user: string | null }> {
  return { user: localStorage.getItem(SESSION_KEY) };
}

export function rootContainer(container: React.ReactNode) {
  return <App>{container}</App>;
}

export const layout: RunTimeLayoutConfig = ({ setInitialState }) => ({
  ...defaultSettings,
  logo: false,
  title: 'ERP Finance Mock',
  menu: { locale: false },
  rightContentRender: () => (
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
