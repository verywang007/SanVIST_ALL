import { useState } from 'react';
import {
  App,
  Button,
  Col,
  DatePicker,
  Drawer,
  Form,
  Input,
  Row,
  Select,
  Space,
  Checkbox,
  Switch,
} from 'antd';
import dayjs from 'dayjs';
import ExclusionDrawer from './ExclusionDrawer';
import DataTable from '@/components/DataTable';
import SelectionModal from '../components/SelectionModal';
import { getCountries, getRoles, saveAccount, type Account } from '@/services/system/users';
export default function AccountDrawer({
  account,
  creating,
  onClose,
  onSaved,
}: {
  account: Account;
  creating: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form] = Form.useForm();
  const [roles, setRoles] = useState(account.roles);
  const [roleDates, setRoleDates] = useState(account.roleDates ?? {});
  const [phonePrefix, setPhonePrefix] = useState(account.phonePrefix ?? '中国大陆 +86');
  const [selected, setSelected] = useState<React.Key[]>([]);
  const [pick, setPick] = useState(false);
  const [exclude, setExclude] = useState<string>();
  const [excludedPermissions, setExcludedPermissions] = useState(account.excludedPermissions ?? {});
  const [defaultRole, setDefaultRole] = useState(account.roles[0]);
  const { message } = App.useApp();
  const roleRows = getRoles();
  const fields = [
    ['account', '账号'],
    ['name', '名称'],
    ['birthday', '出生日期'],
    ['nickname', '昵称'],
    ['gender', '性别'],
    ['country', '国家'],
    ['region', '地区'],
    ['address', '详细地址'],
    ['email', '邮箱'],
    ['phone', '手机号码'],
    ...(creating ? [['password', '密码']] : []),
    ['start', '有效日期从'],
    ['end', '有效日期至'],
  ];
  return (
    <Drawer
      title={creating ? '账号新建' : '账号编辑'}
      open
      width={1000}
      onClose={onClose}
      footer={
        <Space style={{ float: 'right' }}>
          <Button onClick={onClose}>取消</Button>
          <Button
            type="primary"
            onClick={async () => {
              const v = await form.validateFields();
              delete v.password;
              try {
                saveAccount({
                  ...account,
                  ...v,
                  roleDates,
                  excludedPermissions,
                  phonePrefix,
                  roles:
                    defaultRole && roles.includes(defaultRole)
                      ? [defaultRole, ...roles.filter((r) => r !== defaultRole)]
                      : roles,
                  birthday: v.birthday?.format('YYYY-MM-DD') ?? '',
                  start: v.start?.format('YYYY-MM-DD') ?? '',
                  end: v.end?.format('YYYY-MM-DD') ?? '',
                });
                onSaved();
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
      <Form
        form={form}
        initialValues={{
          ...account,
          birthday: account.birthday ? dayjs(account.birthday) : undefined,
          start: account.start ? dayjs(account.start) : undefined,
          end: account.end ? dayjs(account.end) : undefined,
        }}
        labelCol={{ flex: '105px' }}
      >
        <Row gutter={24}>
          {fields.map(([name, label]) => (
            <Col span={12} key={name}>
              <Form.Item
                name={name}
                label={label}
                rules={
                  name === 'name' || name === 'start'
                    ? [{ required: true, message: `请输入${label}` }]
                    : name === 'email'
                      ? [{ type: 'email', message: '请输入正确的邮箱' }]
                      : name === 'end'
                        ? [
                            {
                              validator: (_, v) =>
                                !v ||
                                !form.getFieldValue('start') ||
                                !v.isBefore(form.getFieldValue('start'), 'day')
                                  ? Promise.resolve()
                                  : Promise.reject(new Error('有效日期至不能早于有效日期从')),
                            },
                          ]
                        : []
                }
              >
                {['birthday', 'start', 'end'].includes(name) ? (
                  <DatePicker style={{ width: '100%' }} />
                ) : name === 'gender' ? (
                  <Select
                    allowClear
                    options={['男', '女', '未知'].map((value) => ({ label: value, value }))}
                  />
                ) : name === 'country' ? (
                  <Select allowClear showSearch options={getCountries()} />
                ) : name === 'phone' ? (
                  <Input
                    addonBefore={
                      <Select
                        value={phonePrefix}
                        onChange={setPhonePrefix}
                        options={[
                          '中国大陆 +86',
                          '美国 +1',
                          '印度 +91',
                          '印度尼西亚 +62',
                          '泰国 +66',
                          '新加坡 +65',
                          '德国 +49',
                          '巴西 +55',
                        ].map((value) => ({
                          label: value,
                          value,
                        }))}
                      />
                    }
                  />
                ) : name === 'password' ? (
                  <Input.Password autoComplete="new-password" />
                ) : (
                  <Input disabled={name === 'account' && !creating} />
                )}
              </Form.Item>
            </Col>
          ))}
        </Row>
        {!creating && (
          <Form.Item name="frozen" label="冻结" valuePropName="checked">
            <Switch />
          </Form.Item>
        )}
      </Form>
      <Space style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button
          disabled={!selected.length}
          onClick={() => {
            setRoles(roles.filter((id) => !selected.includes(id)));
            setSelected([]);
          }}
        >
          删除
        </Button>
        <Button type="primary" onClick={() => setPick(true)}>
          新建
        </Button>
      </Space>
      <DataTable
        pagination={false}
        rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
        dataSource={roleRows.filter((r) => roles.includes(r.id))}
        columns={[
          { title: '角色名称', dataIndex: 'name' },
          { title: '租户名称', dataIndex: 'tenant' },
          {
            title: '起始时间',
            render: (_, r) => (
              <DatePicker
                value={roleDates[r.id]?.start ? dayjs(roleDates[r.id].start) : null}
                onChange={(v) =>
                  setRoleDates({
                    ...roleDates,
                    [r.id]: { ...roleDates[r.id], start: v?.format('YYYY-MM-DD') ?? '' },
                  })
                }
              />
            ),
          },
          {
            title: '失效时间',
            render: (_, r) => (
              <DatePicker
                value={roleDates[r.id]?.end ? dayjs(roleDates[r.id].end) : null}
                disabledDate={(v) =>
                  !!roleDates[r.id]?.start && v.isBefore(dayjs(roleDates[r.id].start), 'day')
                }
                onChange={(v) =>
                  setRoleDates({
                    ...roleDates,
                    [r.id]: { ...roleDates[r.id], end: v?.format('YYYY-MM-DD') ?? '' },
                  })
                }
              />
            ),
          },
          ...(!creating
            ? [
                {
                  title: '操作',
                  render: (_: unknown, r: { id: string }) => (
                    <a onClick={() => setExclude(r.id)}>排除权限</a>
                  ),
                },
              ]
            : []),
          {
            title: '默认',
            render: (_, r) => (
              <Checkbox checked={defaultRole === r.id} onChange={() => setDefaultRole(r.id)} />
            ),
          },
        ]}
      />
      {exclude && (
        <ExclusionDrawer
          value={excludedPermissions[exclude] ?? []}
          onChange={(v) => setExcludedPermissions({ ...excludedPermissions, [exclude]: v })}
          onClose={() => setExclude(undefined)}
        />
      )}
      {pick && (
        <SelectionModal
          title="选择角色"
          rows={roleRows}
          initial={roles}
          fields={[
            { type: 'input', name: 'name', label: '角色名称' },
            { type: 'input', name: 'tag', label: '角色标签' },
          ]}
          columns={[
            { title: '角色名称', dataIndex: 'name' },
            { title: '所属租户', dataIndex: 'tenant' },
          ]}
          onCancel={() => setPick(false)}
          onOk={(ids) => {
            setRoles(ids);
            setPick(false);
          }}
        />
      )}
    </Drawer>
  );
}
