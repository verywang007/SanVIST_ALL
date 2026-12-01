import { useState } from 'react';
import { App, Button, Checkbox, Drawer, Form, Input, Space } from 'antd';
import DataTable from '@/components/DataTable';
import SelectionModal from '../components/SelectionModal';
import { assignGroups, getGroups, type Account } from '@/services/system/users';
export default function GroupDrawer({
  account,
  onClose,
  onSaved,
}: {
  account: Account;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [ids, setIds] = useState(account.groups);
  const [selected, setSelected] = useState<React.Key[]>([]);
  const [pick, setPick] = useState(false);
  const [defaultId, setDefaultId] = useState(ids[0]);
  const { message } = App.useApp();
  const rows = getGroups();
  return (
    <Drawer
      title="用户组分配"
      open
      width={600}
      onClose={onClose}
      footer={
        <Space style={{ float: 'right' }}>
          <Button onClick={onClose}>取消</Button>
          <Button
            type="primary"
            onClick={() => {
              assignGroups(
                account,
                defaultId && ids.includes(defaultId)
                  ? [defaultId, ...ids.filter((v) => v !== defaultId)]
                  : ids,
              );
              onSaved();
              message.success('保存成功');
            }}
          >
            确定
          </Button>
        </Space>
      }
    >
      <Form labelCol={{ span: 5 }}>
        <Form.Item label="账号">
          <Input disabled value={account.account} />
        </Form.Item>
        <Form.Item label="名称">
          <Input disabled value={account.name} />
        </Form.Item>
      </Form>
      <Space style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button
          disabled={!selected.length}
          onClick={() => setIds(ids.filter((v) => !selected.includes(v)))}
        >
          删除
        </Button>
        <Button type="primary" onClick={() => setPick(true)}>
          新建
        </Button>
      </Space>
      <DataTable
        pagination={false}
        dataSource={rows.filter((r) => ids.includes(r.id))}
        rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
        columns={[
          { title: '用户组编码', dataIndex: 'code' },
          { title: '用户组名称', dataIndex: 'name' },
          {
            title: '默认',
            render: (_, r) => (
              <Checkbox checked={defaultId === r.id} onChange={() => setDefaultId(r.id)} />
            ),
          },
        ]}
      />
      {pick && (
        <SelectionModal
          title="选择用户组"
          rows={rows}
          initial={ids}
          columns={[
            { title: '用户组编码', dataIndex: 'code' },
            { title: '用户组名称', dataIndex: 'name' },
          ]}
          fields={[
            { type: 'input', name: 'code', label: '用户组编码' },
            { type: 'input', name: 'name', label: '用户组名称' },
          ]}
          onCancel={() => setPick(false)}
          onOk={(v) => {
            setIds(v);
            setPick(false);
          }}
        />
      )}
    </Drawer>
  );
}
