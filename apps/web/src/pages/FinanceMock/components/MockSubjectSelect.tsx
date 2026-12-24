import { Select } from 'antd';
import React from 'react';
import { loadSubjects } from '../services/subjectApi';

interface MockSubjectSelectProps {
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  style?: React.CSSProperties;
}

/**
 * 科目选择（形态照抄 DictSelect：Select＋showSearch＋optionFilterProp）。
 * 数据源＝存储科目（subjectApi 惰性回灌种子；封存科目不再出现在可选项中）；
 * 受控 value/onChange，可直接用作行内编辑控件。
 * 原 SUBJECT_MAP/subjectLabel 导出已迁 services/subjectApi（D3，科目主档入存储）。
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
    options={loadSubjects()
      .filter((s) => !s.sealed)
      .map((s) => ({ value: s.code, label: `${s.code} ${s.name}` }))}
  />
);

export default MockSubjectSelect;
