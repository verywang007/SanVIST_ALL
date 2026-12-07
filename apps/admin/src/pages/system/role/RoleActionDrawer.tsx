import { useState } from 'react';
import { Button, Checkbox, Drawer, Empty, Input, Select, Space, Table, Tree } from 'antd';
import type { Role } from '@/services/system/roles';
const catalogs: Record<string, string[]> = {
  分配客户端: ['MySANY PC', 'MySANY APP', '管理平台'],
  工作台配置: ['设备总览', '待办事项', '运营报表', '快捷入口', '消息通知'],
  维护数据权限: ['所属租户', '所属组织', '所属项目', '本人数据'],
  维护字段权限: ['客户名称', '客户编码', '联系电话', '设备编号', '所属组织'],
};
// 截图只给出操作入口；配置项为本地演示样本，后续可按源系统明细替换。
const permissions = ['客户管理', '系统管理', '通用配置'].map((title, i) => ({
  title,
  key: String(i),
  children: ['查看', '新增', '编辑', '导出'].map((label, j) => ({
    title: label,
    key: `${i}-${j}`,
  })),
}));
export default function RoleActionDrawer({
  title,
  role,
  onCancel,
  onSave,
}: {
  title: string;
  role: Role;
  onCancel: () => void;
  onSave: (settings: Record<string, string[]>) => void;
}) {
  const [selected, setSelected] = useState<string[]>(role.settings?.[title] ?? []);
  const [keyword, setKeyword] = useState('');
  const [range, setRange] = useState(role.settings?.数据范围?.[0] ?? '自定义');
  const options = catalogs[title] ?? [];
  return (
    <Drawer
      title={`${title} — ${role.name}`}
      open
      width={820}
      onClose={onCancel}
      footer={
        <Space style={{ float: 'right' }}>
          <Button onClick={onCancel}>取消</Button>
          <Button
            type="primary"
            onClick={() =>
              onSave({
                ...role.settings,
                [title]: selected,
                ...(title === '维护数据权限' ? { 数据范围: [range] } : {}),
              })
            }
          >
            保存
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <div>
          角色编码：{role.code} 所属租户：{role.tenant}
        </div>
        {title === '维护数据权限' && (
          <Space>
            数据范围
            <Select
              style={{ width: 200 }}
              value={range}
              onChange={setRange}
              options={['全部数据', '本人数据', '自定义'].map((value) => ({ value, label: value }))}
            />
          </Space>
        )}
        <Input.Search
          placeholder="输入名称查询"
          allowClear
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <Space>
          <Button
            onClick={() =>
              setSelected(
                title === '分配权限'
                  ? permissions.flatMap((p) => p.children.map((c) => c.key))
                  : options,
              )
            }
          >
            全选
          </Button>
          <Button onClick={() => setSelected([])}>清空</Button>
          <span>已选 {selected.length} 项</span>
        </Space>
        {title === '分配权限' ? (
          <Tree
            checkable
            defaultExpandAll
            checkedKeys={selected}
            onCheck={(keys) => setSelected((Array.isArray(keys) ? keys : keys.checked).map(String))}
            treeData={permissions.map((p) => ({
              ...p,
              children: p.children.filter(
                (c) => !keyword || `${p.title}${c.title}`.includes(keyword),
              ),
            }))}
          />
        ) : (
          <Table
            rowKey="name"
            pagination={false}
            locale={{ emptyText: <Empty description="暂无匹配配置" /> }}
            dataSource={options.filter((name) => name.includes(keyword)).map((name) => ({ name }))}
            columns={[
              {
                title: '选择',
                width: 70,
                render: (_, r) => (
                  <Checkbox
                    disabled={title === '维护数据权限' && range !== '自定义'}
                    checked={selected.includes(r.name)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...selected, r.name]
                          : selected.filter((v) => v !== r.name),
                      )
                    }
                  />
                ),
              },
              { title: title === '维护字段权限' ? '字段名称' : '名称', dataIndex: 'name' },
              {
                title: '权限说明',
                render: () =>
                  title === '维护字段权限' ? '勾选后允许查看该字段' : '勾选后分配给当前角色',
              },
            ]}
          />
        )}
      </Space>
    </Drawer>
  );
}
