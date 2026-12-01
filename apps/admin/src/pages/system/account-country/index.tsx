import { useState } from 'react';
import { App, Button, Form, Input, Modal, Select } from 'antd';
import PageContainer from '@/components/PageContainer';
import SearchForm, { type SearchField, type SearchValues } from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
import { getAccounts, getCountries, saveAccount, type Account } from '@/services/system/users';
const fields: SearchField[] = [
  { type: 'input', name: 'account', label: '账号' },
  { type: 'input', name: 'name', label: '名称' },
  { type: 'input', name: 'email', label: '邮箱' },
  { type: 'input', name: 'phone', label: '手机号码' },
  {
    type: 'select',
    name: 'userType',
    label: '用户类型',
    options: ['平台用户', '租户用户'].map((value) => ({ label: value, value })),
  },
];
export default function AccountCountry() {
  const [rows, setRows] = useState(getAccounts);
  const [query, setQuery] = useState<SearchValues>({});
  const [editing, setEditing] = useState<Account>();
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const filtered = rows.filter((r) =>
    Object.entries(query).every(
      ([k, v]) => !v || String(r[k as keyof Account] ?? '').includes(String(v)),
    ),
  );
  return (
    <PageContainer title="账户国家权限配置">
      <SearchForm columns={3} fields={fields} onSearch={setQuery} onReset={() => setQuery({})} />
      <DataTable
        showIndex
        dataSource={filtered}
        pagination={{ defaultPageSize: 20 }}
        columns={[
          ...[
            ['account', '账号'],
            ['name', '名称'],
            ['email', '邮箱'],
            ['phone', '手机号码'],
            ['start', '有效日期从'],
            ['end', '有效日期至'],
            ['userType', '用户类型'],
          ].map(([dataIndex, title]) => ({ dataIndex, title, width: 150 })),
          {
            title: '操作',
            width: 160,
            render: (_, r) => (
              <Button
                type="link"
                onClick={() => {
                  setEditing(r);
                  form.setFieldsValue({ countries: r.countries });
                }}
              >
                配置国家权限
              </Button>
            ),
          },
        ]}
      />
      <Modal
        title="配置国家权限"
        open={!!editing}
        width={420}
        onCancel={() => setEditing(undefined)}
        okText="确认"
        onOk={async () => {
          const values = await form.validateFields();
          if (editing) saveAccount({ ...editing, countries: values.countries });
          setRows(getAccounts());
          setEditing(undefined);
          message.success('保存成功');
        }}
      >
        <Form form={form} labelCol={{ span: 6 }}>
          <Form.Item label="账号">
            <Input disabled value={editing?.account} />
          </Form.Item>
          <Form.Item label="名称">
            <Input disabled value={editing?.name} />
          </Form.Item>
          <Form.Item label="邮箱">
            <Input disabled value={editing?.email} />
          </Form.Item>
          <Form.Item label="手机号码">
            <Input disabled value={editing?.phone} />
          </Form.Item>
          <Form.Item
            label="国家"
            name="countries"
            rules={[{ required: true, message: '请选择国家' }]}
          >
            <Select mode="multiple" showSearch options={getCountries()} />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
}
