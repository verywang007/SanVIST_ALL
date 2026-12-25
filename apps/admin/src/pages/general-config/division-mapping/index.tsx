import { useState } from 'react';
import { App, Button, Form, Input, Modal, Select, Space, Tabs, Tag } from 'antd';
import DataTable from '@/components/DataTable';
import SearchForm, { type SearchValues } from '@/components/SearchForm';
import PageContainer from '@/components/PageContainer';
import {
  getDivisionMappings,
  productGroups,
  saveDivisionMappings,
  sourceDivisions,
  type DivisionMapping,
  type DivisionMappingState,
} from '@/services/general-config/division-mapping';

type Editor = { kind: 'division'; row?: DivisionMapping } | { kind: 'group'; id: string };
type Fields = { name: string; sourceDivisions: string[]; divisionId: string };

function matches(value: string, query: unknown) {
  return typeof query !== 'string' || value.toLowerCase().includes(query.trim().toLowerCase());
}

export default function DivisionMappingPage() {
  const { message, modal } = App.useApp();
  const [state, setState] = useState(getDivisionMappings);
  const [activeTab, setActiveTab] = useState('divisions');
  const [divisionQuery, setDivisionQuery] = useState<SearchValues>({});
  const [groupQuery, setGroupQuery] = useState<SearchValues>({});
  const [editor, setEditor] = useState<Editor>();
  const [form] = Form.useForm<Fields>();
  const divisionOptions = state.divisions.map(({ id, name }) => ({ value: id, label: name }));

  const divisions = state.divisions.filter(
    (row) =>
      matches(row.name, divisionQuery.name) &&
      (!divisionQuery.source ||
        row.sourceDivisions.some((source) => source === divisionQuery.source)),
  );
  const groups = productGroups
    .map((group) => ({
      ...group,
      assignment:
        divisionOptions.find(({ value }) => value === state.assignments[group.id])?.label ??
        '未配置',
    }))
    .filter(
      (group) =>
        matches(group.name, groupQuery.name) &&
        (!groupQuery.source || group.division === groupQuery.source) &&
        matches(group.assignment, groupQuery.assignment),
    );
  const sourceOptions = sourceDivisions.map((name) => ({ label: name, value: name }));

  const occupiedSources = new Set(
    state.divisions
      .filter(({ id }) => editor?.kind !== 'division' || id !== editor.row?.id)
      .flatMap(({ sourceDivisions }) => sourceDivisions),
  );

  function persist(next: DivisionMappingState, feedback: string) {
    saveDivisionMappings(next);
    setState(next);
    message.success(feedback);
  }

  function openEditor(next: Editor) {
    form.resetFields();
    form.setFieldsValue(
      next.kind === 'division' ? (next.row ?? {}) : { divisionId: state.assignments[next.id] },
    );
    setEditor(next);
  }

  function submit(values: Fields) {
    if (!editor) return;
    try {
      if (editor.kind === 'group') {
        persist(
          { ...state, assignments: { ...state.assignments, [editor.id]: values.divisionId } },
          '配置成功',
        );
      } else {
        const name = values.name.trim();
        const id = editor.row?.id ?? crypto.randomUUID();
        if (state.divisions.some((row) => row.id !== id && row.name === name)) {
          form.setFields([{ name: 'name', errors: ['事业部名称已存在'] }]);
          return;
        }
        if (values.sourceDivisions.some((source) => occupiedSources.has(source))) {
          form.setFields([
            { name: 'sourceDivisions', errors: ['该 D365 事业部已被其他事业部映射'] },
          ]);
          return;
        }
        const row = { id, name, sourceDivisions: values.sourceDivisions };
        const divisions = editor.row
          ? state.divisions.map((item) => (item.id === id ? row : item))
          : [...state.divisions, row];
        persist({ ...state, divisions }, editor.row ? '编辑成功' : '新增成功');
      }
      setEditor(undefined);
    } catch {
      // 本地服务统一展示写入错误，保留弹窗以便重试。
    }
  }

  function remove(row: DivisionMapping) {
    const assignments = Object.fromEntries(
      Object.entries(state.assignments).filter(([, divisionId]) => divisionId !== row.id),
    );
    const affectedCount = Object.keys(state.assignments).length - Object.keys(assignments).length;
    modal.confirm({
      title: '删除事业部映射',
      content: affectedCount
        ? `确定删除「${row.name}」吗？关联的 ${affectedCount} 个 D365 产品组将变为未配置。`
        : `确定删除「${row.name}」吗？`,
      okButtonProps: { danger: true },
      onOk: async () => {
        persist(
          { divisions: state.divisions.filter(({ id }) => id !== row.id), assignments },
          '删除成功',
        );
      },
    });
  }

  return (
    <PageContainer title="事业部映射管理">
      <Tabs
        activeKey={activeTab}
        tabBarStyle={{ marginBottom: 10 }}
        onChange={setActiveTab}
        tabBarExtraContent={
          activeTab === 'divisions' && (
            <Button type="primary" onClick={() => openEditor({ kind: 'division' })}>
              新增
            </Button>
          )
        }
        items={[
          {
            key: 'divisions',
            label: '事业部映射表',
            children: (
              <>
                <SearchForm
                  columns={3}
                  inlineActions
                  labelWidth={120}
                  onSearch={setDivisionQuery}
                  onReset={() => setDivisionQuery({})}
                  fields={[
                    { type: 'input', name: 'name', label: '事业部名称' },
                    {
                      type: 'select',
                      name: 'source',
                      label: 'D365 事业部名称',
                      options: sourceOptions,
                    },
                  ]}
                />
                <DataTable
                  showIndex
                  dataSource={divisions}
                  columns={[
                    { title: '事业部名称', dataIndex: 'name' },
                    {
                      title: 'D365 事业部名称',
                      dataIndex: 'sourceDivisions',
                      render: (names: string[]) => names.join('、'),
                    },
                    {
                      title: '操作',
                      key: 'action',
                      width: 150,
                      render: (_, row) => (
                        <Space>
                          <Button type="link" onClick={() => openEditor({ kind: 'division', row })}>
                            编辑
                          </Button>
                          <Button type="link" danger onClick={() => remove(row)}>
                            删除
                          </Button>
                        </Space>
                      ),
                    },
                  ]}
                />
              </>
            ),
          },
          {
            key: 'groups',
            label: 'D365产品组关联事业部表',
            children: (
              <>
                <SearchForm
                  columns={3}
                  inlineActions
                  labelWidth={120}
                  onSearch={setGroupQuery}
                  onReset={() => setGroupQuery({})}
                  fields={[
                    { type: 'input', name: 'name', label: 'D365 产品组名称' },
                    {
                      type: 'select',
                      name: 'source',
                      label: 'D365 事业部名称',
                      options: sourceOptions,
                    },
                    { type: 'input', name: 'assignment', label: '关联事业部名称' },
                  ]}
                />
                <DataTable
                  showIndex
                  dataSource={groups}
                  tableLayout="fixed"
                  scroll={{ x: 980 }}
                  columns={[
                    { title: 'D365 产品组编号', dataIndex: 'id', width: 165 },
                    { title: 'D365 产品组名称', dataIndex: 'name' },
                    { title: 'D365 事业部名称', dataIndex: 'division' },
                    {
                      title: '关联事业部名称',
                      dataIndex: 'assignment',
                      render: (name: string, row) =>
                        state.assignments[row.id] ? name : <Tag color="gold">未配置</Tag>,
                    },
                    {
                      title: '操作',
                      key: 'action',
                      width: 100,
                      render: (_, row) => (
                        <Button
                          type="link"
                          onClick={() => openEditor({ kind: 'group', id: row.id })}
                        >
                          配置
                        </Button>
                      ),
                    },
                  ]}
                />
              </>
            ),
          },
        ]}
      />
      <Modal
        title={
          editor?.kind === 'group'
            ? '配置关联事业部'
            : editor?.row
              ? '编辑事业部映射'
              : '新增事业部映射'
        }
        open={!!editor}
        onCancel={() => setEditor(undefined)}
        onOk={() => form.submit()}
        okText="保存"
        cancelText="取消"
        okButtonProps={{ disabled: editor?.kind === 'group' && !divisionOptions.length }}
        forceRender
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          {editor?.kind === 'group' ? (
            <>
              <Form.Item label="D365 产品组">
                {productGroups.find(({ id }) => id === editor.id)?.name}
              </Form.Item>
              <Form.Item
                name="divisionId"
                label="关联事业部名称"
                rules={[{ required: true, message: '请选择事业部' }]}
              >
                <Select
                  options={divisionOptions}
                  placeholder="请选择事业部"
                  notFoundContent="请先在事业部映射表新增事业部"
                />
              </Form.Item>
            </>
          ) : (
            <>
              <Form.Item
                name="name"
                label="事业部名称"
                rules={[{ required: true, whitespace: true, message: '请输入事业部名称' }]}
              >
                <Input maxLength={80} placeholder="请输入事业部名称" />
              </Form.Item>
              <Form.Item
                name="sourceDivisions"
                label="D365 事业部名称"
                rules={[{ required: true, message: '请选择 D365 事业部' }]}
              >
                <Select
                  mode="multiple"
                  placeholder="请选择 D365 事业部"
                  options={sourceOptions.map((option) => ({
                    ...option,
                    disabled:
                      occupiedSources.has(option.value) &&
                      !(
                        editor?.kind === 'division' &&
                        editor.row?.sourceDivisions.includes(option.value)
                      ),
                  }))}
                />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>
    </PageContainer>
  );
}
