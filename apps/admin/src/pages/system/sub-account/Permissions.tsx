import { useState } from 'react';
import { App, Button, Form, Input, Menu, Space, Switch } from 'antd';
import PageContainer from '@/components/PageContainer';
import SearchForm from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
import SelectionModal from '../components/SelectionModal';
import {
  getAccounts,
  getPermissions,
  savePermissions,
  type Account,
} from '@/services/system/users';
export default function Permissions({
  account,
  field,
  onBack,
}: {
  account: Account;
  field: boolean;
  onBack: () => void;
}) {
  const [category, setCategory] = useState('公司');
  const [query, setQuery] = useState<Record<string, unknown>>({});
  const [pick, setPick] = useState(false);
  const [copy, setCopy] = useState(false);
  const [selected, setSelected] = useState<React.Key[]>([]);
  const [rows, setRows] = useState(() => getPermissions(account.id, '公司'));
  const { message } = App.useApp();
  if (field)
    return (
      <PageContainer
        title={
          <Space>
            <Button onClick={onBack}>←</Button>接口字段权限配置
          </Space>
        }
      >
        <SearchForm
          columns={3}
          fields={[
            { type: 'input', name: 'service', label: '服务名' },
            {
              type: 'select',
              name: 'method',
              label: '请求方式',
              options: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((value) => ({
                label: value,
                value,
              })),
            },
            { type: 'input', name: 'path', label: '请求路径' },
            { type: 'input', name: 'description', label: '请求描述' },
          ]}
          onSearch={setQuery}
          onReset={() => setQuery({})}
        />
        <DataTable
          pagination={false}
          dataSource={[]}
          columns={['服务名', '请求方式', '已配置', '请求路径', '请求描述', '操作'].map(
            (title) => ({ title, key: title }),
          )}
        />
      </PageContainer>
    );
  return (
    <PageContainer
      title={
        <Space>
          <Button onClick={onBack}>←</Button>权限维护
        </Space>
      }
      extra={
        <Space>
          菜单维度：
          <Input.Search style={{ width: 160 }} />
          <Button type="primary" onClick={() => setCopy(true)}>
            权限复制
          </Button>
        </Space>
      }
    >
      <p>
        账号:{account.account} 描述:{account.name}
      </p>
      <div style={{ display: 'flex', gap: 24 }}>
        <Menu
          style={{ width: 150, flexShrink: 0 }}
          selectedKeys={[category]}
          items={['公司', '值集', '值集视图', '数据源', '数据组'].map((key) => ({
            key,
            label: key,
          }))}
          onClick={({ key }) => {
            setCategory(key);
            setRows(getPermissions(account.id, key));
            setSelected([]);
            setQuery({});
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <SearchForm
            key={category}
            columns={2}
            fields={[
              {
                type: 'input',
                name: 'code',
                label: category === '公司' ? '代码' : `${category}代码`,
              },
              {
                type: 'input',
                name: 'name',
                label: category === '公司' ? '名称' : `${category}名称`,
              },
            ]}
            onSearch={setQuery}
            onReset={() => setQuery({})}
          />
          <Space style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            {category === '公司' ? (
              <>
                <Button>收起</Button>
                <Button
                  type="primary"
                  onClick={() => {
                    savePermissions(account.id, category, rows);
                    message.success('保存成功');
                  }}
                >
                  保存
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => setPick(true)}>新建权限</Button>
                <Button
                  disabled={!selected.length}
                  onClick={() => {
                    const next = rows.filter((r) => !selected.includes(r.id));
                    setRows(next);
                    savePermissions(account.id, category, next);
                    setSelected([]);
                  }}
                >
                  删除权限
                </Button>
                加入全部：
                <Switch
                  key={category}
                  onChange={(checked) => {
                    savePermissions(
                      account.id,
                      `${category}-all`,
                      checked ? [{ id: 'all', name: '全部', code: 'ALL' }] : [],
                    );
                  }}
                  defaultChecked={getPermissions(account.id, `${category}-all`).length > 0}
                />
              </>
            )}
          </Space>
          <DataTable
            rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
            pagination={false}
            dataSource={rows.filter((r) =>
              Object.entries(query).every(
                ([k, v]) => !v || String(r[k as 'code' | 'name']).includes(String(v)),
              ),
            )}
            columns={[
              {
                title: category === '公司' ? '公司/业务单元/库存组织' : `${category}名称`,
                dataIndex: 'name',
              },
              { title: '代码', dataIndex: 'code' },
            ]}
          />
        </div>
      </div>
      {pick && (
        <SelectionModal
          title={`选择${category}`}
          rows={[]}
          fields={[
            { type: 'input', name: 'code', label: '代码' },
            { type: 'input', name: 'name', label: '名称' },
          ]}
          columns={[
            { title: '代码', dataIndex: 'code' },
            { title: '名称', dataIndex: 'name' },
          ]}
          onCancel={() => setPick(false)}
          onOk={() => setPick(false)}
        />
      )}
      {copy && (
        <SelectionModal
          title="权限复制"
          rows={getAccounts().filter((a) => a.id !== account.id)}
          fields={[
            { type: 'input', name: 'account', label: '账号' },
            { type: 'input', name: 'name', label: '名称' },
          ]}
          columns={[
            { title: '账号', dataIndex: 'account' },
            { title: '名称', dataIndex: 'name' },
          ]}
          multiple={false}
          onCancel={() => setCopy(false)}
          onOk={(ids) => {
            if (!ids.length) return;
            ['公司', '值集', '值集视图', '数据源', '数据组'].forEach((c) =>
              savePermissions(account.id, c, getPermissions(ids[0], c)),
            );
            setRows(getPermissions(account.id, category));
            setCopy(false);
            message.success('复制成功');
          }}
        />
      )}
      <Form hidden />
    </PageContainer>
  );
}
