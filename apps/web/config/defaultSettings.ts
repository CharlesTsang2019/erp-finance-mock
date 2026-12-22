import type { ProLayoutProps } from '@ant-design/pro-components';

const Settings: ProLayoutProps & {
  /** 独立壳挂在根路径，不需要 basename */
  basename: string;
} = {
  navTheme: 'light',
  colorPrimary: '#1890ff',
  layout: 'mix',
  contentWidth: 'Fluid',
  fixedHeader: false,
  fixSiderbar: true,
  title: 'ERP Finance Mock',
  logo: false,
  basename: '/',
  token: {},
};

export default Settings;
