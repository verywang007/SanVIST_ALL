import NamesModal from './NamesModal';
import { GlobalOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { App, Button, Drawer, Form, Input, Space, Switch, Badge } from 'antd';
import PageContainer from '@/components/PageContainer';
import SearchForm, { type SearchValues } from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
import SelectionModal from '../components/SelectionModal';
import {
  getAccounts,
  getGroups,
  newGroup,
  removeGroup,
  saveGroup,
  type UserGroup,
} from '@/services/system/users';
export default function UserGroups() {
  const [rows, setRows] = useState(getGroups);
  const [query, setQuery] = useState<SearchValues>({});
  const [editing, setEditing] = useState<UserGroup>();
  const [creating, setCreating] = useState(false);
  const [members, setMembers] = useState<string[]>([]);
  const [selected, setSelected] = useState<React.Key[]>([]);
  const [pick, setPick] = useState(false);
  const [filterPick, setFilterPick] = useState(false);
  const [form] = Form.useForm();
  const [namesOpen, setNamesOpen] = useState(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const { message, modal } = App.useApp();
  const users = getAccounts();
  const open = (row: UserGroup, isNew = false) => {
    setEditing(row);
    setCreating(isNew);
    setMembers(row.members);
    setTranslations(row.translations);
    setSelected([]);
    form.setFieldsValue(row);
  };
  return (
    <PageContainer
      title="用户组管理"
      extra={
        <Button type="primary" onClick={() => open(newGroup(), true)}>
          ＋ 新建
        </Button>
      }
    >
      <SearchForm
        columns={3}
        fields={[
          { type: 'input', name: 'code', label: '用户组编码' },
          { type: 'input', name: 'name', label: '用户组名称' },
          {
            type: 'custom',
            name: 'user',
            label: '用户',
            render: () => (
              <Input.Search
                readOnly
                value={query.user ? users.find((u) => u.id === query.user)?.account : ''}
                onSearch={() => setFilterPick(true)}
              />
            ),
          },
        ]}
        onSearch={(v) => setQuery({ ...v, user: query.user })}
        onReset={() => setQuery({})}
      />
      <DataTable
        dataSource={rows.filter(
          (r) =>
            (!query.code || r.code.includes(String(query.code))) &&
            (!query.name || r.name.includes(String(query.name))) &&
            (!query.user || r.members.includes(String(query.user))),
        )}
        pagination={{ defaultPageSize: 10 }}
        columns={[
          { title: '用户组编码', dataIndex: 'code', width: 180 },
          { title: '用户组名称', dataIndex: 'name', width: 180 },
          { title: '备注说明', dataIndex: 'remark' },
          {
            title: '状态',
            width: 90,
            render: (_, r) => (
              <Badge
                status={r.enabled ? 'success' : 'default'}
                text={r.enabled ? '启用' : '停用'}
              />
            ),
          },
          {
            title: '操作',
            width: 130,
            render: (_, r) => (
              <Space>
                <a onClick={() => open(r)}>编辑</a>
                <a
                  onClick={() =>
                    modal.confirm({
                      title: '确认删除该用户组？',
                      onOk: () => {
                        removeGroup(r.id);
                        setRows(getGroups());
                        message.success('删除成功');
                      },
                    })
                  }
                >
                  删除
                </a>
              </Space>
            ),
          },
        ]}
      />
      <Drawer
        title={creating ? '新建用户组' : '编辑用户组'}
        open={!!editing}
        width={520}
        onClose={() => setEditing(undefined)}
        footer={
          <Space style={{ float: 'right' }}>
            <Button onClick={() => setEditing(undefined)}>取消</Button>
            <Button
              type="primary"
              onClick={async () => {
                const v = await form.validateFields();
                try {
                  if (editing) saveGroup({ ...editing, ...v, members, translations });
                  setRows(getGroups());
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
        <Form form={form} labelCol={{ span: 7 }}>
          <Form.Item
            name="code"
            label="用户组编码"
            rules={[{ required: true, message: '请输入用户组编码' }]}
          >
            <Input disabled={!creating} />
          </Form.Item>
          <Form.Item
            name="name"
            label="用户组名称"
            rules={[{ required: true, message: '请输入用户组名称' }]}
          >
            <Input suffix={<GlobalOutlined onClick={() => setNamesOpen(true)} />} />
          </Form.Item>
          <Form.Item name="remark" label="备注说明">
            <Input />
          </Form.Item>
          <Form.Item name="enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
        <Space style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
          <Button
            disabled={!selected.length}
            onClick={() => {
              setMembers(members.filter((id) => !selected.includes(id)));
              setSelected([]);
            }}
          >
            删除
          </Button>
          <Button type="primary" onClick={() => setPick(true)}>
            新增
          </Button>
        </Space>
        <DataTable
          pagination={false}
          dataSource={users.filter((u) => members.includes(u.id))}
          columns={[
            { title: '用户账号', dataIndex: 'account' },
            { title: '用户名称', dataIndex: 'name' },
          ]}
          rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
        />
      </Drawer>
      {namesOpen && (
        <NamesModal
          value={{ ...translations, 简体中文: form.getFieldValue('name') ?? '' }}
          onCancel={() => setNamesOpen(false)}
          onOk={(v) => {
            setTranslations(v);
            form.setFieldValue('name', v['简体中文']);
            setNamesOpen(false);
          }}
        />
      )}
      {(pick || filterPick) && (
        <SelectionModal
          title={pick ? '新增用户' : '选择用户'}
          rows={users}
          columns={[
            { title: '用户账号', dataIndex: 'account' },
            { title: '用户名称', dataIndex: 'name' },
          ]}
          fields={[
            { type: 'input', name: 'account', label: '用户账号' },
            { type: 'input', name: 'name', label: '用户名称' },
          ]}
          multiple={!filterPick}
          onCancel={() => {
            setPick(false);
            setFilterPick(false);
          }}
          onOk={(ids) => {
            if (filterPick) setQuery({ ...query, user: ids[0] });
            else setMembers([...new Set([...members, ...ids])]);
            setPick(false);
            setFilterPick(false);
          }}
        />
      )}
    </PageContainer>
  );
}
