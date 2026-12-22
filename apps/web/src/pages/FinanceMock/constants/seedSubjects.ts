import type { MockSubject } from '../services/types';

/**
 * 科目种子：小企业会计准则常用科目（一级 4 位为主，个别二级演示级次）。
 * id 即科目编码。
 */
export const SEED_SUBJECTS: MockSubject[] = [
  { id: '1001', code: '1001', name: '库存现金', level: 1 },
  { id: '1002', code: '1002', name: '银行存款', level: 1 },
  { id: '100201', code: '100201', name: '工行', level: 2, parentCode: '1002' },
  { id: '100202', code: '100202', name: '建行', level: 2, parentCode: '1002' },
  { id: '1122', code: '1122', name: '应收账款', level: 1 },
  { id: '1123', code: '1123', name: '预付账款', level: 1 },
  { id: '1403', code: '1403', name: '原材料', level: 1 },
  { id: '1405', code: '1405', name: '库存商品', level: 1 },
  { id: '1601', code: '1601', name: '固定资产', level: 1 },
  { id: '1602', code: '1602', name: '累计折旧', level: 1 },
  { id: '2202', code: '2202', name: '应付账款', level: 1 },
  { id: '2211', code: '2211', name: '应付职工薪酬', level: 1 },
  { id: '2221', code: '2221', name: '应交税费', level: 1 },
  { id: '4001', code: '4001', name: '实收资本', level: 1 },
  { id: '5001', code: '5001', name: '生产成本', level: 1 },
  { id: '5101', code: '5101', name: '制造费用', level: 1 },
  { id: '6001', code: '6001', name: '主营业务收入', level: 1 },
  { id: '6401', code: '6401', name: '主营业务成本', level: 1 },
  { id: '6601', code: '6601', name: '销售费用', level: 1 },
  { id: '6602', code: '6602', name: '管理费用', level: 1 },
  { id: '6603', code: '6603', name: '财务费用', level: 1 },
];
