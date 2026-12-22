import { Select } from 'antd';
import React from 'react';
import { SEED_SUBJECTS } from '../constants/seedSubjects';

interface MockSubjectSelectProps {
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  style?: React.CSSProperties;
}

/** 科目编码 → 名称（保存分录时回填冗余名、展示态渲染共用） */
export const SUBJECT_MAP: Record<string, { code: string; name: string }> = Object.fromEntries(
  SEED_SUBJECTS.map((s) => [s.code, { code: s.code, name: s.name }]),
);

/** 科目展示文案：编码＋名称 */
export function subjectLabel(code?: string): string {
  if (!code) return '';
  const hit = SUBJECT_MAP[code];
  return hit ? `${hit.code} ${hit.name}` : code;
}

/**
 * 科目选择（形态照抄 DictSelect：Select＋showSearch＋optionFilterProp）。
 * 数据源为种子科目，零后端耦合；受控 value/onChange，可直接用作行内编辑控件。
 */
const MockSubjectSelect: React.FC<MockSubjectSelectProps> = ({
  value,
  onChange,
  disabled,
  placeholder,
  style,
}) => (
  <Select
    value={value}
    onChange={onChange}
    disabled={disabled}
    placeholder={placeholder || '请选择科目'}
    style={{ width: '100%', ...style }}
    showSearch
    optionFilterProp="label"
    options={SEED_SUBJECTS.map((s) => ({
      value: s.code,
      label: `${s.code} ${s.name}`,
    }))}
  />
);

export default MockSubjectSelect;
