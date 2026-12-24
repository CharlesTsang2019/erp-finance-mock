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
      {
        path: '/op4/settings',
        name: '基础设置',
        routes: [
          {
            path: '/op4/settings/book',
            name: '账套参数',
            component: './FinanceMock/Settings/Book',
          },
          {
            path: '/op4/settings/periods',
            name: '会计期间',
            component: './FinanceMock/Settings/Periods',
          },
          {
            path: '/op4/settings/subjects',
            name: '会计科目',
            component: './FinanceMock/Settings/Subjects',
          },
          {
            path: '/op4/settings/aux-dims',
            name: '辅助核算档案',
            component: './FinanceMock/Settings/AuxDims',
          },
          {
            path: '/op4/settings/partner-mappings',
            name: '往来单位对照',
            component: './FinanceMock/Settings/PartnerMappings',
          },
          {
            path: '/op4/settings/pay-accounts',
            name: '付款方式与银行账户',
            component: './FinanceMock/Settings/PayAccounts',
          },
          {
            path: '/op4/settings/cash-flow-items',
            name: '现金流量项目',
            component: './FinanceMock/Settings/CashFlowItems',
          },
          {
            path: '/op4/settings/voucher-templates',
            name: '凭证模板',
            component: './FinanceMock/Settings/VoucherTemplates',
          },
        ],
      },
      { path: '/op4/vouchers', name: '凭证管理', component: './FinanceMock/Vouchers' },
    ],
  },
  { path: '/', redirect: '/op4/workbench' },
  { path: '*', layout: false, component: './404' },
];
