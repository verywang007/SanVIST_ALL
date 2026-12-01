import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { App, Button, Descriptions, Drawer, Form, Input, Modal, Space, Tabs, Checkbox } from 'antd';
import PageContainer from '@/components/PageContainer';
import DataTable from '@/components/DataTable';
import SearchForm, { type SearchValues } from '@/components/SearchForm';
import { PRIVACY_WORKFLOWS, type WorkflowConfig } from '@/config/privacyWorkflows';
import {
  readRows,
  writeRows,
  exportRows,
  getVisiblePeople,
  type WorkflowRow,
} from '@/services/privacy-workflows';
function Workflow({ config }: { config: WorkflowConfig }) {
  const [rows, setRows] = useState(() => readRows(config.path, config.fields));
  const [query, setQuery] = useState<SearchValues>({});
  const [detail, setDetail] = useState<WorkflowRow>();
  const [edit, setEdit] = useState<WorkflowRow>();
  const [action, setAction] = useState<{ row: WorkflowRow; name: string }>();
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<React.Key[]>([]);
  const [scope, setScope] = useState(false);
  const [people, setPeople] = useState<string[]>([]);
  const [form] = Form.useForm();
  const { message, modal } = App.useApp();
  const persist = (next: WorkflowRow[]) => {
    setRows(next);
    writeRows(config.path, next);
  };
  const filtered = rows.filter((r) =>
    Object.entries(query).every(([k, v]) => !v || (r.values[k] ?? '').includes(String(v))),
  );
  const editable = ['配置', '内容', '活动', '订单', '工单', '链接', '发放', '绑定'].includes(
    config.kind,
  );
  const operations: Record<string, string[]> = {
    审核: ['通过', '驳回'],
    反馈: ['回复', '处理完成'],
    工单: ['派工', '处理完成', '关闭'],
    订单: ['发货', '完成', '取消订单'],
    内容: ['发布', '下架', '绑定官方账号'],
    消息: ['查看发送记录', '重新发送'],
    发放: ['发放'],
    绑定: ['绑定', '解绑'],
    链接: ['设置可见范围'],
    活动: ['报名数据', '配置报名字段'],
    配置: ['启用', '停用'],
  };
  const openEdit = (r: WorkflowRow) => {
    setEdit(r);
    form.setFieldsValue(r.values);
  };
  return (
    <PageContainer
      title={config.name}
      extra={
        <Space>
          <Button onClick={() => exportRows(config.name, config.fields, filtered)}>导出</Button>
          {editable && (
            <Button
              type="primary"
              onClick={() => openEdit({ id: crypto.randomUUID(), values: {}, records: [] })}
            >
              新建
            </Button>
          )}
        </Space>
      }
    >
      <SearchForm
        columns={3}
        fields={config.fields.slice(0, 6).map((f) => ({ type: 'input', name: f, label: f }))}
        onSearch={setQuery}
        onReset={() => setQuery({})}
      />
      {selected.length > 0 && (
        <Button
          style={{ marginBottom: 16 }}
          onClick={() =>
            exportRows(
              config.name,
              config.fields,
              rows.filter((r) => selected.includes(r.id)),
            )
          }
        >
          导出所选
        </Button>
      )}
      <DataTable
        dataSource={filtered}
        rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
        pagination={{ defaultPageSize: 10 }}
        columns={[
          ...config.fields.map((f) => ({
            title: f,
            key: f,
            width: 160,
            render: (_: unknown, r: WorkflowRow) => r.values[f],
          })),
          {
            title: '操作',
            fixed: 'right',
            width: 260,
            render: (_, r) => (
              <Space wrap>
                <a onClick={() => setDetail(r)}>详情</a>
                {editable && <a onClick={() => openEdit(r)}>编辑</a>}
                {(operations[config.kind] ?? []).map((name) => (
                  <a
                    key={name}
                    onClick={() => {
                      setText('');
                      setAction({ row: r, name });
                    }}
                  >
                    {name}
                  </a>
                ))}
                {editable && (
                  <a
                    onClick={() =>
                      modal.confirm({
                        title: '确认删除？',
                        onOk: () => persist(rows.filter((v) => v.id !== r.id)),
                      })
                    }
                  >
                    删除
                  </a>
                )}
              </Space>
            ),
          },
        ]}
      />
      <Drawer
        title={`${config.name}详情`}
        open={!!detail}
        width={760}
        onClose={() => setDetail(undefined)}
      >
        <Tabs
          items={[
            {
              key: 'info',
              label: '基本信息',
              children: (
                <Descriptions
                  column={1}
                  bordered
                  items={config.fields.map((f) => ({
                    key: f,
                    label: f,
                    children: detail?.values[f] ?? '—',
                  }))}
                />
              ),
            },
            {
              key: 'records',
              label: '操作记录',
              children: detail?.records.map((s, i) => <p key={i}>{s}</p>),
            },
          ]}
        />
      </Drawer>
      <Drawer
        title={`${edit && rows.some((r) => r.id === edit.id) ? '编辑' : '新建'}${config.name}`}
        open={!!edit}
        width={700}
        onClose={() => setEdit(undefined)}
        footer={
          <Space>
            <Button onClick={() => setEdit(undefined)}>取消</Button>
            <Button
              type="primary"
              onClick={() => {
                if (!edit) return;
                const next = {
                  ...edit,
                  values: form.getFieldsValue(),
                  records: [...edit.records, '保存 ' + new Date().toLocaleString()],
                };
                persist(
                  rows.some((r) => r.id === next.id)
                    ? rows.map((r) => (r.id === next.id ? next : r))
                    : [next, ...rows],
                );
                setEdit(undefined);
                message.success('保存成功');
              }}
            >
              保存
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical">
          {config.fields.map((f) => (
            <Form.Item name={f} label={f} key={f}>
              {/内容|描述|地址/.test(f) ? <Input.TextArea rows={3} /> : <Input />}
            </Form.Item>
          ))}
          {config.kind === '链接' && <Button onClick={() => setScope(true)}>设置可见范围</Button>}
        </Form>
      </Drawer>
      <Modal
        title={action?.name}
        open={!!action}
        onCancel={() => setAction(undefined)}
        onOk={() => {
          if (!action) return;
          if (action.name === '设置可见范围') {
            setScope(true);
            setAction(undefined);
            return;
          }
          persist(
            rows.map((r) =>
              r.id === action.row.id
                ? {
                    ...r,
                    values: {
                      ...r.values,
                      ...(/通过|完成|启用|停用|下架|发布|关闭|发货|取消|驳回/.test(action.name)
                        ? { [config.fields.find((f) => f.includes('状态')) ?? '状态']: action.name }
                        : {}),
                    },
                    records: [
                      ...r.records,
                      `${action.name}：${text} ${new Date().toLocaleString()}`,
                    ],
                  }
                : r,
            ),
          );
          setAction(undefined);
          message.success('操作完成');
        }}
      >
        <Input.TextArea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            action?.name === '绑定官方账号' ? '输入手机号查询用户' : '填写操作内容或备注'
          }
        />
        {action?.name === '配置报名字段' && <Checkbox.Group options={['姓名', '手机号', '邮箱']} />}
      </Modal>
      <Modal
        title="可见范围"
        open={scope}
        onCancel={() => setScope(false)}
        onOk={() => {
          form.setFieldValue('可见范围', people.join('、'));
          setScope(false);
        }}
      >
        <Input.Search placeholder="搜索用户姓名" />
        <Checkbox.Group
          options={getVisiblePeople()}
          value={people}
          onChange={(v) => setPeople(v.map(String))}
        />
      </Modal>
    </PageContainer>
  );
}
export default function PrivacyWorkflows() {
  const { pathname } = useLocation();
  const config = PRIVACY_WORKFLOWS.find((c) => c.path === pathname);
  return config ? <Workflow key={config.path} config={config} /> : null;
}
