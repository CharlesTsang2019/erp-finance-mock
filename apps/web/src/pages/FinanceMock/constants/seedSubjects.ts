import type {
  MockAuxDimension,
  MockDirection,
  MockSubject,
  MockSubjectCategory,
} from '../services/types';

/**
 * 科目种子：小企业会计准则常用科目（一级 4 位为主，个别二级演示级次）。
 * id 即科目编码；类别按编码首位归类；已使用科目不能删除、只能封存（删除校验在 subjectApi）。
 * 用紧凑元数据表＋装配函数生成，避免逐条对象字面量的结构性重复（PR #17 重复率门禁）。
 * level 由 4-2-2-2 级次规则按编码长度推导（4 位一级，每 +2 位升一级）。
 */
type SubjectSeedRow = [
  code: string,
  name: string,
  parentCode: string | undefined,
  category: MockSubjectCategory,
  direction: MockDirection,
  isCash: boolean,
  isProfitLoss: boolean,
  auxDimensions: MockAuxDimension[],
];

const SUBJECT_SEED_ROWS: SubjectSeedRow[] = [
  ['1001', '库存现金', undefined, 'ASSET', 'DEBIT', true, false, []],
  ['1002', '银行存款', undefined, 'ASSET', 'DEBIT', true, false, []],
  ['100201', '工行', '1002', 'ASSET', 'DEBIT', true, false, []],
  ['100202', '建行', '1002', 'ASSET', 'DEBIT', true, false, []],
  ['1122', '应收账款', undefined, 'ASSET', 'DEBIT', false, false, ['CUSTOMER']],
  ['1123', '预付账款', undefined, 'ASSET', 'DEBIT', false, false, ['SUPPLIER']],
  ['1403', '原材料', undefined, 'ASSET', 'DEBIT', false, false, []],
  ['1405', '库存商品', undefined, 'ASSET', 'DEBIT', false, false, []],
  ['1601', '固定资产', undefined, 'ASSET', 'DEBIT', false, false, []],
  ['1602', '累计折旧', undefined, 'ASSET', 'CREDIT', false, false, []],
  ['2202', '应付账款', undefined, 'LIABILITY', 'CREDIT', false, false, ['SUPPLIER']],
  ['2211', '应付职工薪酬', undefined, 'LIABILITY', 'CREDIT', false, false, ['EMPLOYEE']],
  ['2221', '应交税费', undefined, 'LIABILITY', 'CREDIT', false, false, []],
  ['4001', '实收资本', undefined, 'EQUITY', 'CREDIT', false, false, []],
  ['5001', '生产成本', undefined, 'COST', 'DEBIT', false, false, []],
  ['5101', '制造费用', undefined, 'COST', 'DEBIT', false, false, ['DEPARTMENT']],
  ['6001', '主营业务收入', undefined, 'PROFIT_LOSS', 'CREDIT', false, true, []],
  ['6401', '主营业务成本', undefined, 'PROFIT_LOSS', 'DEBIT', false, true, []],
  ['6601', '销售费用', undefined, 'PROFIT_LOSS', 'DEBIT', false, true, ['DEPARTMENT']],
  ['6602', '管理费用', undefined, 'PROFIT_LOSS', 'DEBIT', false, true, ['DEPARTMENT']],
  ['6603', '财务费用', undefined, 'PROFIT_LOSS', 'DEBIT', false, true, []],
];

export const SEED_SUBJECTS: MockSubject[] = SUBJECT_SEED_ROWS.map(
  ([code, name, parentCode, category, direction, isCash, isProfitLoss, auxDimensions]) => ({
    id: code,
    code,
    name,
    level: (code.length - 4) / 2 + 1,
    parentCode,
    category,
    direction,
    isCash,
    isProfitLoss,
    auxDimensions,
    sealed: false,
  }),
);
