import { history } from '@umijs/max';
import { Button, Card, Form, Input } from 'antd';
import React from 'react';
import { SESSION_KEY } from '@/constants/session';

const MockLogin: React.FC = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
    <Card title="ERP Finance Mock（演示登录）" style={{ width: 360 }}>
      <Form
        initialValues={{ username: 'demo' }}
        onFinish={({ username }) => {
          localStorage.setItem(SESSION_KEY, username);
          history.push('/op4/workbench');
        }}
      >
        <Form.Item name="username" rules={[{ required: true, message: '请输入任意用户名' }]}>
          <Input placeholder="任意用户名" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block>
          进入演示
        </Button>
      </Form>
    </Card>
  </div>
);

export default MockLogin;
