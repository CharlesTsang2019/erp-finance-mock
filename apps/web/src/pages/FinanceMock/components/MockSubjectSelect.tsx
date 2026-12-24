import { Select } from 'antd';
import React from 'react';
import { entrySubjectOptions } from '../services/subjectApi';

interface MockSubjectSelectProps {
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  style?: React.CSSProperties;
}

/**
 * 科目选择（形态照抄 DictSelect：Select＋showSearch＋optionFilterProp）。
 * 数据源＝entrySubjectOptions（PR #17 F-02：仅未封存的末级科目可记账）；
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
    options={entrySubjectOptions().map((s) => ({ value: s.code, label: `${s.code} ${s.name}` }))}
  />
);

export default MockSubjectSelect;
