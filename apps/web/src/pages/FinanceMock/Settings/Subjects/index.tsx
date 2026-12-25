import { PlusOutlined } from '@ant-design/icons';
import {
  ModalForm,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { App, Alert, Button, Card, Form, Input, Select, Space, Tag } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import DemoWatermark from '../../components/DemoWatermark';
import { ConfirmActionButton, LinkActionButton } from '../../components/listActions';
import {
  AUX_DIMENSION_COLORS,
  AUX_DIMENSION_LABELS,
  DIRECTION_LABELS,
  SUBJECT_CATEGORY_COLORS,
  SUBJECT_CATEGORY_LABELS,
  SUBJECT_CATEGORY_OPTIONS,
} from '../../constants';
import { isBizSuccess } from '../../services/mockApi';
import { deleteSubject, listSubjects, saveSubject, sealSubject } from '../../services/subjectApi';
import type { MockSubject, SubjectFilter, SubjectInput } from '../../services/types';

interface SearchFormValues {
  keyword?: string;
  category?: MockSubject['category'];
  sealed?: boolean;
}

/** 表格树节点（科目＋children） */
type SubjectNode = MockSubject & { children?: SubjectNode[] };

/** 按 parentCode 组树（同级按编码排序） */
function buildTree(list: MockSubject[]): SubjectNode[] {
  const nodes = [...list].sort((a, b) => a.code.localeCompare(b.code)).map((s) => ({ ...s }));
  const byCode = new Map(nodes.map((n) => [n.code, n]));
  const roots: SubjectNode[] = [];
  nodes.forEach((n) => {
    if (n.parentCode && byCode.has(n.parentCode)) {
      const parent = byCode.get(n.parentCode) as SubjectNode;
      parent.children = [...(parent.children ?? []), n];
    } else {
      roots.push(n);
    }
  });
  return roots;
}

/** 弹窗标题（编辑/新增下级/新增一级三分支；独立函数避免嵌套三元） */
function modalTitle(editing?: MockSubject, parent?: MockSubject): string {
  if (editing) return `编辑科目 ${editing.code}`;
  if (parent) return `在 ${parent.code} ${parent.name} 下新增科目`;
  return '新增一级科目';
}

/** 新增/编辑科目弹窗（新增下级时编码前缀提示；编辑时编码锁定） */
const SubjectFormModal: React.FC<{
  open: boolean;
  editing?: MockSubject;
  parent?: MockSubject;
  onClose: () => void;
  onSubmit: (values: SubjectInput) => Promise<boolean>;
}> = ({ open, editing, parent, onClose, onSubmit }) => (
  <ModalForm<SubjectInput>
    title={modalTitle(editing, parent)}
    width={520}
    open={open}
    onOpenChange={(next) => {
      if (!next) onClose();
    }}
    modalProps={{ destroyOnHidden: true }}
    initialValues={
      editing
        ? { ...editing }
        : {
            name: '',
            category: 'ASSET',
            direction: 'DEBIT',
            isCash: false,
            isProfitLoss: false,
            auxDimensions: [],
          }
    }
    onFinish={onSubmit}
  >
    <ProFormText
      name="code"
      label="科目编码"
      disabled={!!editing}
      placeholder={parent ? `以 ${parent.code} 开头，如 ${parent.code}01` : '4 位编码，如 1001'}
      extra={editing ? '科目编码不可修改' : '级次规则：4 位一级，每级 +2 位，最长四级'}
      rules={[{ required: true, message: '请输入科目编码' }]}
    />
    <ProFormText
      name="name"
      label="科目名称"
      rules={[{ required: true, message: '请输入科目名称' }]}
    />
    <ProFormSelect
      name="category"
      label="类别"
      options={SUBJECT_CATEGORY_OPTIONS}
      rules={[{ required: true, message: '请选择类别' }]}
    />
    <ProFormSelect
      name="direction"
      label="余额方向"
      options={[
        { value: 'DEBIT', label: '借' },
        { value: 'CREDIT', label: '贷' },
      ]}
      rules={[{ required: true, message: '请选择余额方向' }]}
    />
    <ProFormSwitch name="isCash" label="现金类（分录须配现金流量项目）" />
    <ProFormSwitch name="isProfitLoss" label="损益类" />
    <ProFormSelect
      name="auxDimensions"
      label="挂接辅助核算维度"
      mode="multiple"
      options={Object.entries(AUX_DIMENSION_LABELS).map(([value, label]) => ({ value, label }))}
      extra="往来科目必须挂客户或供应商维度"
    />
  </ModalForm>
);

/**
 * 会计科目（P-04）：树形维护＋查询＋模拟新增/编辑/封存/删除。
 * 业务规则（需求 v1 §5.2）：末级科目才能记账；已使用科目不能删除，只能封存（删除校验在服务层）。
 */
const SubjectsPage: React.FC = () => {
  const { message } = App.useApp();
  const [searchForm] = Form.useForm<SearchFormValues>();
  const [rows, setRows] = useState<SubjectNode[]>([]);
  const [allRows, setAllRows] = useState<MockSubject[]>([]);
  const [loading, setLoading] = useState(false);
  const [appliedFilter, setAppliedFilter] = useState<SubjectFilter>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MockSubject | undefined>(undefined);
  /** 新增下级时的父科目（决定编码前缀占位） */
  const [parentOfNew, setParentOfNew] = useState<MockSubject | undefined>(undefined);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSubjects(appliedFilter);
      if (isBizSuccess(res)) {
        setAllRows(res.data);
        setRows(buildTree(res.data));
        setExpandedKeys(
          res.data.filter((s) => res.data.some((c) => c.parentCode === s.code)).map((s) => s.code),
        );
      } else {
        message.error(res.message || '加载科目失败');
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilter, message]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const openCreate = (parent?: MockSubject) => {
    setEditing(undefined);
    setParentOfNew(parent);
    setFormOpen(true);
  };

  const openEdit = (row: MockSubject) => {
    setEditing(row);
    setParentOfNew(undefined);
    setFormOpen(true);
  };

  const handleSave = async (values: SubjectInput): Promise<boolean> => {
    const res = await saveSubject({
      ...values,
      id: editing?.id,
      code: editing ? editing.code : values.code,
    });
    if (res.code === 200) {
      message.success(editing ? '科目已更新' : '科目已新增');
      loadRows();
      setFormOpen(false);
      return true;
    }
    message.error(res.message);
    return false;
  };

  const handleSeal = async (row: MockSubject, sealed: boolean) => {
    const res = await sealSubject(row.code, sealed);
    if (res.code === 200) {
      message.success(sealed ? `科目 ${row.code} 已封存` : `科目 ${row.code} 已解封`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleDelete = async (row: MockSubject) => {
    const res = await deleteSubject(row.code);
    if (res.code === 200) {
      message.success(`科目 ${row.code} 已删除`);
      loadRows();
    } else {
      message.error(res.message);
    }
  };

  const handleSearch = () => {
    const values = searchForm.getFieldsValue();
    setAppliedFilter({
      keyword: values.keyword?.trim() || undefined,
      category: values.category,
      sealed: values.sealed,
    });
  };

  const actionColumn: ProColumns<MockSubject> = {
    title: '操作',
    valueType: 'option' as const,
    width: 220,
    fixed: 'right' as const,
    render: (_: unknown, record: MockSubject) => {
      const isLeaf = !allRows.some((s) => s.parentCode === record.code);
      const doms: React.ReactNode[] = [
        ...(record.level < 4
          ? [
              <LinkActionButton
                key="addChild"
                label="新增下级"
                onClick={() => openCreate(record)}
              />,
            ]
          : []),
        <LinkActionButton key="edit" label="编辑" onClick={() => openEdit(record)} />,
        <ConfirmActionButton
          key="seal"
          title={
            record.sealed
              ? `确认解封科目 ${record.code}？`
              : `确认封存科目 ${record.code}？封存后不可记账`
          }
          label={record.sealed ? '解封' : '封存'}
          onConfirm={() => handleSeal(record, !record.sealed)}
        />,
      ];
      if (isLeaf) {
        doms.push(
          <ConfirmActionButton
            key="delete"
            title={`确认删除科目 ${record.code}？已被凭证使用的科目只能封存`}
            label="删除"
            danger
            onConfirm={() => handleDelete(record)}
          />,
        );
      }
      return doms;
    },
  };

  const columns: ProColumns<MockSubject>[] = [
    { title: '科目编码', dataIndex: 'code', width: 120 },
    { title: '科目名称', dataIndex: 'name', width: 160 },
    {
      title: '类别',
      dataIndex: 'category',
      width: 90,
      render: (_, record: MockSubject) => (
        <Tag color={SUBJECT_CATEGORY_COLORS[record.category]}>
          {SUBJECT_CATEGORY_LABELS[record.category]}
        </Tag>
      ),
    },
    {
      title: '余额方向',
      dataIndex: 'direction',
      width: 90,
      render: (_, record: MockSubject) => DIRECTION_LABELS[record.direction],
    },
    {
      title: '末级',
      dataIndex: 'leaf',
      width: 70,
      align: 'center' as const,
      render: (_, record: MockSubject) =>
        allRows.some((s) => s.parentCode === record.code) ? '否' : '是',
    },
    {
      title: '现金类',
      dataIndex: 'isCash',
      width: 80,
      align: 'center' as const,
      render: (_, record: MockSubject) => (record.isCash ? '是' : '—'),
    },
    {
      title: '损益类',
      dataIndex: 'isProfitLoss',
      width: 80,
      align: 'center' as const,
      render: (_, record: MockSubject) => (record.isProfitLoss ? '是' : '—'),
    },
    {
      title: '挂接辅助核算',
      dataIndex: 'auxDimensions',
      width: 200,
      render: (_, record: MockSubject) =>
        record.auxDimensions.length === 0
          ? '—'
          : record.auxDimensions.map((d) => (
              <Tag key={d} color={AUX_DIMENSION_COLORS[d]}>
                {AUX_DIMENSION_LABELS[d]}
              </Tag>
            )),
    },
    {
      title: '封存',
      dataIndex: 'sealed',
      width: 80,
      render: (_, record: MockSubject) =>
        record.sealed ? <Tag color="red">已封存</Tag> : <Tag>正常</Tag>,
    },
    actionColumn,
  ];

  return (
    <>
      <Alert
        style={{ marginBottom: 16 }}
        type="info"
        showIcon
        message="末级科目才能记账；已使用科目不能删除，只能封存；封存科目不在凭证科目选择中出现。科目编码级次 4-2-2-2（账套参数）。"
      />
      <DemoWatermark>
        <Card style={{ marginBottom: 16 }}>
          <Form form={searchForm} layout="inline" onFinish={handleSearch}>
            <Form.Item name="keyword" label="关键字">
              <Input placeholder="编码/名称模糊查询" style={{ width: 180 }} allowClear />
            </Form.Item>
            <Form.Item name="category" label="类别">
              <Select
                placeholder="请选择类别"
                style={{ width: 120 }}
                allowClear
                options={SUBJECT_CATEGORY_OPTIONS}
              />
            </Form.Item>
            <Form.Item name="sealed" label="封存">
              <Select
                placeholder="全部"
                style={{ width: 120 }}
                allowClear
                options={[
                  { value: false, label: '未封存' },
                  { value: true, label: '已封存' },
                ]}
              />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit">
                  查询
                </Button>
                <Button
                  onClick={() => {
                    searchForm.resetFields();
                    setAppliedFilter({});
                  }}
                >
                  重置
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
        <Card styles={{ body: { paddingTop: 8 } }}>
          <ProTable<SubjectNode>
            rowKey="code"
            headerTitle="会计科目"
            search={false}
            options={false}
            loading={loading}
            dataSource={rows}
            columns={columns}
            scroll={{ x: 'max-content' }}
            pagination={false}
            expandable={{
              expandedRowKeys: expandedKeys,
              onExpandedRowsChange: (keys) => setExpandedKeys([...keys]),
            }}
            toolBarRender={() => [
              <Button key="new" type="primary" icon={<PlusOutlined />} onClick={() => openCreate()}>
                新增一级科目
              </Button>,
            ]}
          />
        </Card>
      </DemoWatermark>
      <SubjectFormModal
        open={formOpen}
        editing={editing}
        parent={parentOfNew}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
      />
    </>
  );
};

export default SubjectsPage;
