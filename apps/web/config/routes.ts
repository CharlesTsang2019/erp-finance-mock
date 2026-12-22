export default [
  {
    path: '/user',
    layout: false,
    routes: [{ name: '登录', path: '/user/login', component: './User/Login' }],
  },
  {
    path: '/op4',
    name: '财务管理',
    routes: [
      { path: '/op4', redirect: '/op4/workbench', exact: true },
      { path: '/op4/workbench', name: '财务工作台', component: './FinanceMock/Workbench' },
      { path: '/op4/vouchers', name: '凭证管理', component: './FinanceMock/Vouchers' },
    ],
  },
  { path: '/', redirect: '/op4/workbench' },
  { path: '*', layout: false, component: './404' },
];
