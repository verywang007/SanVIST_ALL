import { useState, type Key } from 'react';
import { Button, Checkbox, Drawer, Input, Space, Table, Tag } from 'antd';
import type { Role } from '@/services/system/roles';
import styles from './permissions.module.css';
interface Permission {
  key: string;
  name: string;
  type?: string;
  children?: Permission[];
}
// 名称及可见层级按源截图记录；未提供的下级明细不虚构业务按钮。
const modules = [
  '活动管理模块',
  '活动管理',
  '审核检查',
  '配置管理',
  '租户默认菜单',
  '数据管理',
  '设备管理',
  '预警中心',
  '社区管理',
  '积分商城管理',
  '知识库管理',
  '保养台账管理',
  '运营活动管理',
];
const data: Permission[] = modules.map((name, i) => ({
  key: `module-${i}`,
  name,
  children:
    i === 0
      ? [
          {
            key: 'activity-list',
            name: '活动列表',
            children: [{ key: 'activity-default', name: '默认权限集', type: 'API' }],
          },
          {
            key: 'crowd',
            name: '人群管理',
            children: [{ key: 'crowd-default', name: '默认权限集', type: 'API' }],
          },
        ]
      : [{ key: `default-${i}`, name: '默认权限集', type: 'API' }],
}));
const flatten = (items: Permission[]): Permission[] =>
  items.flatMap((item) => [item, ...flatten(item.children ?? [])]);
const all = flatten(data);
function filter(items: Permission[], query: string): Permission[] {
  return items.flatMap((item) => {
    if (item.name.includes(query)) return [item];
    const children = filter(item.children ?? [], query);
    return children.length ? [{ ...item, children }] : [];
  });
}
export default function PermissionDrawer({
  role,
  onClose,
  onChange,
}: {
  role: Role;
  onClose: () => void;
  onChange: (settings: Record<string, string[]>) => void;
}) {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Key[]>(['module-0', 'activity-list']);
  const [checked, setChecked] = useState(role.settings?.分配权限 ?? []);
  const toggle = (item: Permission, value: boolean) => {
    const ids = flatten([item]).map((r) => r.key);
    const next = value
      ? [...new Set([...checked, ...ids])]
      : checked.filter((id) => !ids.includes(id));
    setChecked(next);
    onChange({ ...role.settings, 分配权限: next });
  };
  return (
    <Drawer
      title={`给“${role.name}”分配权限`}
      open
      width="32.3%"
      rootClassName={styles.drawer}
      onClose={onClose}
      footer={
        <Button type="primary" onClick={onClose}>
          关闭
        </Button>
      }
    >
      <div className={styles.search}>
        <Space>
          <span>权限名称：</span>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPressEnter={() => {
              setQuery(input.trim());
              if (input.trim()) setExpanded(all.map((r) => r.key));
            }}
          />
        </Space>
        <Space>
          <Button
            onClick={() => {
              setInput('');
              setQuery('');
            }}
          >
            重置
          </Button>
          <Button
            type="primary"
            onClick={() => {
              setQuery(input.trim());
              if (input.trim()) setExpanded(all.map((r) => r.key));
            }}
          >
            查询
          </Button>
        </Space>
      </div>
      <div className={styles.toolbar}>
        <Space>
          <Button onClick={() => setExpanded([])}>全部收起</Button>
          <Button onClick={() => setExpanded(all.filter((r) => r.children).map((r) => r.key))}>
            全部展开
          </Button>
        </Space>
      </div>
      <Table<Permission>
        bordered
        size="small"
        pagination={false}
        dataSource={query ? filter(data, query) : data}
        scroll={{ y: 'calc(100vh - 310px)' }}
        expandable={{
          expandedRowKeys: expanded,
          onExpandedRowsChange: (keys) => setExpanded([...keys]),
          indentSize: 14,
        }}
        columns={[
          { title: '权限名称', dataIndex: 'name', width: '57%' },
          {
            title: '权限类型',
            dataIndex: 'type',
            width: '26%',
            render: (value) => (value ? <Tag color="cyan">{value}</Tag> : null),
          },
          {
            title: '操作',
            width: '17%',
            render: (_, item) => {
              const ids = flatten([item]).map((r) => r.key);
              const count = ids.filter((id) => checked.includes(id)).length;
              return (
                <Checkbox
                  aria-label={`分配${item.name}`}
                  checked={count === ids.length}
                  indeterminate={count > 0 && count < ids.length}
                  onChange={(e) => toggle(item, e.target.checked)}
                />
              );
            },
          },
        ]}
      />
    </Drawer>
  );
}
