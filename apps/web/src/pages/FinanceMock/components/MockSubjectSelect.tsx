import { Select } from 'antd';
import React from 'react';
import { entrySubjectOptions } from '../shared/subject';

interface MockSubjectSelectProps {
  /** 科目列表（父页面取一次后传入，选择器自身不取数） */
  subjects: FinanceAPI.Subject[];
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
 */
const MockSubjectSelect: React.FC<MockSubjectSelectProps> = ({
  subjects,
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
    options={entrySubjectOptions(subjects).map((s) => ({
      value: s.code,
      label: `${s.code} ${s.name}`,
    }))}
  />
);

export default MockSubjectSelect;
