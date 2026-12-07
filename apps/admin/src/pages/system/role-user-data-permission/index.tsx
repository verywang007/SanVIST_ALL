import { useMemo, useState } from 'react';
import { App, Badge, Button, Card, Col, Input, Radio, Row, Select, Space, Switch, Tag, Typography } from 'antd';
import { SafetyCertificateOutlined, EyeOutlined } from '@ant-design/icons';
import PageContainer from '@/components/PageContainer';
import DataTable from '@/components/DataTable';
import {
  getRoleUserDataPermissions,
  saveRoleUserDataPermission,
} from '@/services/system/roleUserDataPermission';
import type { RoleUserDataPermission, UserDataViewMode } from '@/mock/system/roleUserDataPermission';
import { colors } from '@/theme';

const { Text } = Typography;

export default function RoleUserDataPermissionPage() {
  const [rows, setRows] = useState(getRoleUserDataPermissions);
  const [keyword, setKeyword] = useState('');
  const [tenant, setTenant] = useState<string>();
  const { message } = App.useApp();
  const tenants = [...new Set(rows.map((row) => row.tenant))];
  const visibleRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          (!keyword ||
            row.roleName.toLowerCase().includes(keyword.toLowerCase()) ||
            row.roleCode.toLowerCase().includes(keyword.toLowerCase())) &&
          (!tenant || row.tenant === tenant),
      ),
    [keyword, rows, tenant],
  );

  const update = (
    roleId: string,
    changes: Partial<Pick<RoleUserDataPermission, 'viewMode' | 'exportEnabled'>>,
  ) => {
    const updated = saveRoleUserDataPermission(roleId, changes);
    setRows(getRoleUserDataPermissions());
    message.success(`「${updated.roleName}」权限已保存并立即生效`);
  };

  return (
    <PageContainer
      title="用户数据查看权限配置"
      extra={
        <Space>
          <SafetyCertificateOutlined style={{ color: colors.success }} />
          <Text type="secondary">角色权限配置 · 保存后立即生效</Text>
        </Space>
      }
    >
      <Card size="small" bordered={false} style={{ marginBottom: 16, background: '#f8fafc' }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} md={8}>
            <Input.Search
              allowClear
              placeholder="搜索角色名称 / 编码"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </Col>
          <Col xs={24} md={7}>
            <Select
              allowClear
              placeholder="全部所属租户"
              style={{ width: '100%' }}
              value={tenant}
              onChange={setTenant}
              options={tenants.map((value) => ({ label: value, value }))}
            />
          </Col>
          <Col flex="auto" />
          <Col>
            <Space size={18}>
              <Text type="secondary">共 {visibleRows.length} 个角色</Text>
              <Button
                type="link"
                onClick={() => {
                  setKeyword('');
                  setTenant(undefined);
                }}
              >
                重置筛选
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <DataTable<RoleUserDataPermission>
        dataSource={visibleRows}
        pagination={{ defaultPageSize: 10, showTotal: (total) => `共 ${total} 个角色` }}
        columns={[
          {
            title: '角色',
            width: 250,
            render: (_, row) => (
              <Space direction="vertical" size={1}>
                <Text strong>{row.roleName}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>{row.roleCode}</Text>
              </Space>
            ),
          },
          { title: '所属租户', dataIndex: 'tenant', width: 150 },
          {
            title: '用户数据查看方式',
            width: 300,
            render: (_, row) => (
              <Radio.Group
                optionType="button"
                buttonStyle="solid"
                size="small"
                value={row.viewMode}
                onChange={(event) => update(row.roleId, { viewMode: event.target.value as UserDataViewMode })}
                options={[
                  { label: <><EyeOutlined /> 脱敏查看</>, value: 'masked' },
                  { label: '明文查看', value: 'plaintext' },
                ]}
              />
            ),
          },
          {
            title: '导出权限',
            width: 190,
            render: (_, row) => (
              <Space>
                <Switch
                  size="small"
                  checked={row.exportEnabled}
                  disabled={row.viewMode !== 'plaintext'}
                  onChange={(checked) => update(row.roleId, { exportEnabled: checked })}
                />
                <Text type={row.exportEnabled ? undefined : 'secondary'}>
                  {row.exportEnabled ? '允许导出' : '关闭'}
                </Text>
                {row.viewMode !== 'plaintext' && <Tag>需明文查看</Tag>}
              </Space>
            ),
          },
          {
            title: '配置状态',
            width: 125,
            render: (_, row) => (
              <Badge
                status={row.updatedAt === '—' ? 'default' : 'success'}
                text={row.updatedAt === '—' ? '默认配置' : '已配置'}
              />
            ),
          },
          {
            title: '最近更新',
            width: 190,
            render: (_, row) => (
              <Space direction="vertical" size={1}>
                <span>{row.updatedAt}</span>
                <Text type="secondary" style={{ fontSize: 12 }}>{row.updatedBy}</Text>
              </Space>
            ),
          },
        ]}
      />

      <Card
        size="small"
        title={<Space><EyeOutlined /> 脱敏显示规则</Space>}
        styles={{ body: { padding: '8px 12px' } }}
        style={{ marginTop: 12 }}
      >
        <Row gutter={[8, 6]}>
          <Col xs={24} sm={12} lg={6}><RuleCard field="姓名 / 昵称" example="张*华" detail="保留首尾字符，中间隐藏" /></Col>
          <Col xs={24} sm={12} lg={6}><RuleCard field="联系电话" example="******42" detail="仅显示末 2 位，国家区号一并隐藏" /></Col>
          <Col xs={24} sm={12} lg={6}><RuleCard field="邮箱" example="a***@example.com" detail="隐藏邮箱前缀主体，保留域名" /></Col>
          <Col xs={24} sm={12} lg={6}><RuleCard field="地址" example="中国 · 上海市 · 详细地址已隐藏" detail="显示国家/地区及城市，不显示街道门牌" /></Col>
        </Row>
      </Card>

    </PageContainer>
  );
}

function RuleCard({ field, example, detail }: { field: string; example: string; detail: string }) {
  return (
    <div style={{ minHeight: 42, padding: '3px 8px', background: '#fafbfd', borderRadius: 2 }}>
      <Space size={6} wrap>
        <Text type="secondary" style={{ fontSize: 12 }}>{field}</Text>
        <Text strong style={{ fontSize: 13 }}>{example}</Text>
        <Text type="secondary" style={{ fontSize: 11 }}>{detail}</Text>
      </Space>
    </div>
  );
}
