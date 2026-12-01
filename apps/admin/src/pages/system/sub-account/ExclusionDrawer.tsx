import { useState } from 'react';
import { Badge, Button, Drawer, Space } from 'antd';
import DataTable from '@/components/DataTable';
import { MENU, type MenuNode } from '@/config/menu';
interface Permission {
  id: string;
  name: string;
  children?: Permission[];
}
const tree = (nodes: MenuNode[], prefix = ''): Permission[] =>
  nodes.map((n) => ({
    id: `${prefix}/${n.name}`,
    name: n.name,
    ...(n.children ? { children: tree(n.children, `${prefix}/${n.name}`) } : {}),
  }));
const permissionTree = tree([
  MENU.find((n) => n.name === '系统管理')!,
  ...[
    '开发管理',
    '消息管理',
    '文件管理',
    '调度服务',
    '基础数据',
    '通用导入',
    '接口平台',
    '报表平台',
    '平台治理',
    '审计管理',
    '打印管理',
  ].map((name) => ({ name, children: [{ name: '查看' }, { name: '管理' }] })),
]);
const allKeys = (rows: Permission[]): string[] =>
  rows.flatMap((r) => [r.id, ...allKeys(r.children ?? [])]);
export default function ExclusionDrawer({
  value,
  onChange,
  onClose,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState<React.Key[]>([]);
  return (
    <Drawer
      title="排除权限"
      open
      width={800}
      onClose={onClose}
      footer={
        <Button type="primary" style={{ float: 'right' }} onClick={onClose}>
          关闭
        </Button>
      }
    >
      <Space style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button onClick={() => setExpanded([])}>全部收起</Button>
        <Button onClick={() => setExpanded(allKeys(permissionTree))}>全部展开</Button>
      </Space>
      <DataTable
        pagination={false}
        dataSource={permissionTree}
        expandable={{
          expandedRowKeys: expanded,
          onExpandedRowsChange: (keys) => setExpanded([...keys]),
        }}
        columns={[
          { title: '权限名称', dataIndex: 'name' },
          { title: '权限类型', render: (_, r) => (r.children ? '' : '菜单') },
          {
            title: '是否屏蔽',
            render: (_, r) => (
              <Badge
                status={value.includes(r.id) ? 'success' : 'error'}
                text={value.includes(r.id) ? '是' : '否'}
              />
            ),
          },
          {
            title: '操作',
            render: (_, r) =>
              !r.children && (
                <a
                  onClick={() =>
                    onChange(
                      value.includes(r.id) ? value.filter((v) => v !== r.id) : [...value, r.id],
                    )
                  }
                >
                  {value.includes(r.id) ? '取消屏蔽' : '屏蔽'}
                </a>
              ),
          },
        ]}
      />
    </Drawer>
  );
}
