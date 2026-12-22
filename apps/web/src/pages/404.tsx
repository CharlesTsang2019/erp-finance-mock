import { history } from '@umijs/max';
import { Button, Result } from 'antd';
import React from 'react';

const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const NotFoundPage: React.FC = () => (
  <div style={pageStyle}>
    <Result
      status="404"
      title="404"
      subTitle="抱歉，您访问的页面不存在。"
      extra={
        <Button type="primary" onClick={() => history.push('/op4/workbench')}>
          返回财务工作台
        </Button>
      }
    />
  </div>
);

export default NotFoundPage;
