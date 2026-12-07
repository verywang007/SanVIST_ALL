import { useState } from 'react';
import { App, Badge, Button, Col, Drawer, Form, Input, Row, Select, Space, Dropdown } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';
import PageContainer from '@/components/PageContainer';
import SearchForm, { type SearchValues } from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
import { getRoles, newRole, saveRole, type Role } from '@/services/system/roles';
import { getAccounts } from '@/services/system/users';
import SelectionModal from '../components/SelectionModal';
import PermissionDrawer from './PermissionDrawer';
import RoleActionDrawer from './RoleActionDrawer';
import NamesModal from '../user-group/NamesModal';
export default function Roles() {
  const [rows, setRows] = useState(getRoles);
  const [query, setQuery] = useState<SearchValues>({});
  const [editing, setEditing] = useState<Role>();
  const [mode, setMode] = useState('');
  const [current, setCurrent] = useState('0');
  const [members, setMembers] = useState<Role>();
  const [action, setAction] = useState<{ title: string; role: Role }>();
  const [names, setNames] = useState(false);
  const [form] = Form.useForm();
  const { message, modal } = App.useApp();
  const open = (action: string, row?: Role) => {
    const value =
      action === '修改'
        ? structuredClone(row!)
        : {
            ...newRole(),
            ...(action === '复制' ? { ...row, id: crypto.randomUUID(), code: '', name: '' } : {}),
            ...(action === '继承' ? { inherit: row?.name } : {}),
          };
    setMode(action);
    setEditing(value);
    form.setFieldsValue(value);
  };
  const persist = (r: Role) => {
    saveRole(r);
    setRows(getRoles());
  };
  const users = getAccounts();
  return (
    <PageContainer
      title="角色管理"
      extra={
        <Space>
          当前角色：
          <Select
            style={{ width: 230 }}
            value={current}
            onChange={setCurrent}
            options={rows.map((r) => ({ label: r.name, value: r.id }))}
          />
          <Button type="primary" onClick={() => open('创建角色')}>
            ＋ 创建角色
          </Button>
        </Space>
      }
    >
      <SearchForm
        columns={3}
        fields={[
          { type: 'input', name: 'name', label: '角色名称' },
          {
            type: 'select',
            name: 'tag',
            label: '标签',
            options: [
              { label: '管理员', value: '管理员' },
              { label: '业务角色', value: '业务角色' },
            ],
          },
          {
            type: 'select',
            name: 'enabled',
            label: '状态',
            options: [
              { label: '启用', value: 'true' },
              { label: '停用', value: 'false' },
            ],
          },
        ]}
        onSearch={setQuery}
        onReset={() => setQuery({})}
      />
      <DataTable
        dataSource={rows.filter(
          (r) =>
            (!query.name || r.name.includes(String(query.name))) &&
            (!query.tag || r.tags.includes(String(query.tag))) &&
            (!query.enabled || String(r.enabled) === query.enabled),
        )}
        pagination={{ defaultPageSize: 20 }}
        columns={[
          { title: '角色名称', dataIndex: 'name' },
          { title: '角色编码', dataIndex: 'code' },
          { title: '所属租户', dataIndex: 'tenant' },
          {
            title: '状态',
            render: (_, r) => (
              <Badge
                status={r.enabled ? 'success' : 'default'}
                text={r.enabled ? '启用' : '停用'}
              />
            ),
          },
          { title: '继承自', dataIndex: 'inherit' },
          { title: '创建人', render: () => '' },
          {
            title: '操作',
            width: 280,
            render: (_, r) => (
              <Space>
                <a onClick={() => open('复制', r)}>复制</a>
                {r.id !== '0' && (
                  <>
                    <a onClick={() => open('继承', r)}>继承</a>
                    <a onClick={() => open('修改', r)}>编辑</a>
                  </>
                )}
                {r.id === '0' && <a onClick={() => setMembers(r)}>分配用户</a>}
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [
                      { key: 'status', label: r.enabled ? '禁用' : '启用' },
                      ...[
                        '分配用户',
                        '分配客户端',
                        '分配权限',
                        '工作台配置',
                        '维护数据权限',
                        '维护字段权限',
                      ].map((label) => ({ key: label, label })),
                    ],
                    onClick: ({ key }) => {
                      if (key === 'status') {
                        modal.confirm({
                          title: `确认${r.enabled ? '禁用' : '启用'}「${r.name}」？`,
                          content: '此操作仅修改本地原型角色状态。',
                          onOk: () => {
                            persist({ ...r, enabled: !r.enabled });
                            message.success('状态已更新');
                          },
                        });
                      } else if (key === '分配用户') setMembers(r);
                      else setAction({ title: key, role: r });
                    },
                  }}
                >
                  <a onClick={(e) => e.preventDefault()}>操作⌄</a>
                </Dropdown>
              </Space>
            ),
          },
        ]}
      />
      <Drawer
        title={mode === '修改' ? `修改「${editing?.name}」` : mode}
        open={!!editing}
        width={900}
        onClose={() => setEditing(undefined)}
        footer={
          <Space style={{ float: 'right' }}>
            <Button onClick={() => setEditing(undefined)}>取消</Button>
            <Button
              type="primary"
              onClick={async () => {
                const values = await form.validateFields();
                try {
                  persist({ ...editing!, ...values });
                  setEditing(undefined);
                  message.success('保存成功');
                } catch (e) {
                  message.error((e as Error).message);
                }
              }}
            >
              确定
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="horizontal" labelCol={{ span: 7 }}>
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item label="父级管理角色">
                <Input disabled value={rows.find((r) => r.id === current)?.name} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="继承自" name="inherit">
                <Input disabled />
              </Form.Item>
            </Col>
            {[
              ['code', '角色编码'],
              ['name', '角色名称'],
              ['tenant', '所属租户'],
              ['description', '角色描述'],
            ].map(([key, label]) => (
              <Col span={12} key={key}>
                <Form.Item
                  name={key}
                  label={label}
                  rules={
                    key !== 'description' ? [{ required: true, message: `请输入${label}` }] : []
                  }
                >
                  <Input
                    disabled={key === 'tenant' || (key === 'code' && mode === '修改')}
                    suffix={
                      key === 'name' ? <GlobalOutlined onClick={() => setNames(true)} /> : undefined
                    }
                  />
                </Form.Item>
              </Col>
            ))}
            <Col span={12}>
              <Form.Item name="tags" label="角色标签">
                <Select
                  mode="tags"
                  options={['管理员', '业务角色'].map((value) => ({ label: value, value }))}
                />
              </Form.Item>
            </Col>
          </Row>
          {mode === '修改' && (
            <Form.Item label="角色路径">
              <Input disabled value={`role/organization/default/administrator/${editing?.code}`} />
            </Form.Item>
          )}
        </Form>
      </Drawer>
      {action?.title === '分配权限' && (
        <PermissionDrawer
          role={action.role}
          onClose={() => setAction(undefined)}
          onChange={(settings) => {
            const role = { ...action.role, settings };
            persist(role);
            setAction({ ...action, role });
          }}
        />
      )}
      {action && action.title !== '分配权限' && (
        <RoleActionDrawer
          title={action.title}
          role={action.role}
          onCancel={() => setAction(undefined)}
          onSave={(settings) => {
            persist({ ...action.role, settings });
            setAction(undefined);
            message.success('保存成功');
          }}
        />
      )}
      {names && (
        <NamesModal
          value={{ ...editing?.translations, 简体中文: form.getFieldValue('name') || '' }}
          onCancel={() => setNames(false)}
          onOk={(v) => {
            setEditing({ ...editing!, translations: v });
            form.setFieldValue('name', v['简体中文']);
            setNames(false);
          }}
        />
      )}
      {members && (
        <SelectionModal
          title={`分配用户 — ${members.name}`}
          rows={users}
          columns={[
            { title: '用户账号', dataIndex: 'account' },
            { title: '用户名称', dataIndex: 'name' },
          ]}
          fields={[
            { type: 'input', name: 'account', label: '用户账号' },
            { type: 'input', name: 'name', label: '用户名称' },
          ]}
          initial={members.members}
          multiple
          onCancel={() => setMembers(undefined)}
          onOk={(ids) => {
            persist({ ...members, members: ids });
            setMembers(undefined);
            message.success('用户分配成功');
          }}
        />
      )}
    </PageContainer>
  );
}
