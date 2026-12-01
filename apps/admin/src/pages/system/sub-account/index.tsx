import { useState } from 'react';
import { App, Button, Dropdown, Form, Input, Modal, Space, Badge } from 'antd';
import PageContainer from '@/components/PageContainer';
import SearchForm, { type SearchField, type SearchValues } from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
import { downloadCsv, getAccounts, newAccount, type Account } from '@/services/system/users';
import AccountDrawer from './AccountDrawer';
import GroupDrawer from './GroupDrawer';
import Permissions from './Permissions';
import ImportView from './ImportView';
const fields: SearchField[] = [
  { type: 'input', name: 'account', label: '账号' },
  {
    type: 'select',
    name: 'userType',
    label: '用户类型',
    options: ['平台用户', '租户用户'].map((value) => ({ label: value, value })),
  },
  { type: 'input', name: 'phone', label: '手机号码' },
  { type: 'input', name: 'email', label: '邮箱' },
  { type: 'input', name: 'name', label: '名称' },
  { type: 'input', name: 'employeeName', label: '员工姓名' },
  { type: 'input', name: 'employeeCode', label: '员工编码' },
];
export default function SubAccounts() {
  const [rows, setRows] = useState(getAccounts);
  const [page, setPage] = useState({ current: 1, pageSize: 10 });
  const [query, setQuery] = useState<SearchValues>({ userType: '平台用户' });
  const [editing, setEditing] = useState<Account>();
  const [creating, setCreating] = useState(false);
  const [group, setGroup] = useState<Account>();
  const [permission, setPermission] = useState<{ account: Account; field: boolean }>();
  const [importTitle, setImportTitle] = useState('');
  const [password, setPassword] = useState<Account>();
  const [form] = Form.useForm();
  const { message, modal } = App.useApp();
  const refresh = () => {
    setRows(getAccounts());
    setEditing(undefined);
    setGroup(undefined);
  };
  const filtered = rows.filter((r) =>
    Object.entries(query).every(
      ([k, v]) => !v || String(r[k as keyof Account] ?? '').includes(String(v)),
    ),
  );
  if (permission) return <Permissions {...permission} onBack={() => setPermission(undefined)} />;
  if (importTitle) return <ImportView title={importTitle} onBack={() => setImportTitle('')} />;
  return (
    <PageContainer
      title="子账户管理"
      extra={
        <Space wrap>
          <Dropdown
            menu={{
              items: [
                { key: 'all', label: '导出全部' },
                { key: 'current', label: '导出当前页' },
              ],
              onClick: ({ key }) =>
                downloadCsv(
                  '子账户',
                  key === 'all'
                    ? filtered
                    : filtered.slice(
                        (page.current - 1) * page.pageSize,
                        page.current * page.pageSize,
                      ),
                ),
            }}
          >
            <Button>导出⌄</Button>
          </Dropdown>
          {['权限导入', '角色导入', '账户导入'].map((title) => (
            <Button key={title} onClick={() => setImportTitle(title)}>
              {title}
            </Button>
          ))}
          <Button
            type="primary"
            onClick={() => {
              setCreating(true);
              setEditing(newAccount());
            }}
          >
            ＋ 新建
          </Button>
        </Space>
      }
    >
      <SearchForm
        columns={3}
        fields={fields}
        initialValues={{ userType: '平台用户' }}
        onSearch={(v) => {
          setQuery(v);
          setPage({ ...page, current: 1 });
        }}
        onReset={() => {
          setQuery({ userType: '平台用户' });
          setRows(getAccounts());
        }}
      />
      <DataTable
        dataSource={filtered}
        pagination={{ ...page, onChange: (current, pageSize) => setPage({ current, pageSize }) }}
        columns={[
          ...(
            [
              'account',
              'name',
              'email',
              'phone',
              'start',
              'end',
              'employeeName',
              'employeeCode',
            ] as const
          ).map((dataIndex, i) => ({
            title: [
              '账号',
              '名称',
              '邮箱',
              '手机号码',
              '有效日期从',
              '有效日期至',
              '员工姓名',
              '员工编码',
            ][i],
            dataIndex,
            render: (value: string, row: Account) =>
              dataIndex === 'phone' && value
                ? `${row.phonePrefix.split(' ').at(-1) ?? ''} ${value}`
                : value,
            width: i < 4 ? 160 : 130,
          })),
          {
            title: '冻结',
            width: 80,
            render: (_, r) => (
              <Badge status={r.frozen ? 'default' : 'success'} text={r.frozen ? '是' : '否'} />
            ),
          },
          {
            title: '操作',
            fixed: 'right',
            width: 220,
            render: (_, r) => (
              <Space>
                <a
                  onClick={() => {
                    setCreating(false);
                    setEditing(r);
                  }}
                >
                  编辑
                </a>
                <a onClick={() => setGroup(r)}>用户组</a>
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: ['维护数据权限', '维护字段权限', '修改密码', '重置密码'].map(
                      (label) => ({ key: label, label }),
                    ),
                    onClick: ({ key }) => {
                      if (key === '修改密码') {
                        form.resetFields();
                        setPassword(r);
                      } else if (key === '重置密码')
                        modal.confirm({
                          title: '确定重置密码？',
                          onOk: () => message.success('密码重置流程演示完成'),
                        });
                      else setPermission({ account: r, field: key === '维护字段权限' });
                    },
                  }}
                >
                  <a>操作⌄</a>
                </Dropdown>
              </Space>
            ),
          },
        ]}
      />
      {editing && (
        <AccountDrawer
          key={editing.id}
          account={editing}
          creating={creating}
          onClose={() => setEditing(undefined)}
          onSaved={refresh}
        />
      )}
      {group && (
        <GroupDrawer
          key={group.id}
          account={group}
          onClose={() => setGroup(undefined)}
          onSaved={refresh}
        />
      )}
      <Modal
        title="修改密码"
        open={!!password}
        onCancel={() => {
          setPassword(undefined);
          form.resetFields();
        }}
        onOk={async () => {
          await form.validateFields();
          setPassword(undefined);
          form.resetFields();
          message.success('密码修改流程演示完成');
        }}
      >
        <Form form={form} labelCol={{ span: 6 }}>
          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="confirm"
            label="确认密码"
            dependencies={['password']}
            rules={[
              { required: true, message: '请确认密码' },
              {
                validator: (_, v) =>
                  !v || form.getFieldValue('password') === v
                    ? Promise.resolve()
                    : Promise.reject(new Error('两次密码不一致')),
              },
            ]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
}
