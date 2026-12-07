import { useState } from 'react';
import { App, Badge, Button, Drawer, Form, Input, Modal, Select, Space, Switch, Tag } from 'antd';
import dayjs from 'dayjs';
import PageContainer from '@/components/PageContainer';
import SearchForm, { type SearchValues, type SearchField } from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
import {
  auditColumns,
  auditSearch,
  readAudit,
  writeAudit,
  exportAudit,
  type AuditRow,
} from '@/services/audit';
export default function AuditPage({ name }: { name: string }) {
  const [rows, setRows] = useState(() => readAudit(name));
  const [query, setQuery] = useState<SearchValues>({});
  const [editing, setEditing] = useState<AuditRow>();
  const [view, setView] = useState<AuditRow>();
  const [details, setDetails] = useState(false);
  const [form] = Form.useForm();
  const { message, modal } = App.useApp();
  const config = name.endsWith('配置');
  const save = (next: AuditRow[]) => {
    setRows(next);
    writeAudit(name, next);
  };
  const filtered = rows.filter((row) =>
    Object.entries(query).every(([k, v]) => {
      if (!v) return true;
      if (Array.isArray(v) && v.length === 2)
        return (
          dayjs(String(row[k])).valueOf() >= dayjs(v[0]).startOf('day').valueOf() &&
          dayjs(String(row[k])).valueOf() <= dayjs(v[1]).endOf('day').valueOf()
        );
      return String(row[k] ?? '').includes(String(v));
    }),
  );
  const open = (r?: AuditRow) => {
    const value = r ?? {
      id: crypto.randomUUID(),
      记录请求参数: true,
      记录响应参数: true,
      记录操作数据: true,
    };
    setEditing(value);
    form.resetFields();
    form.setFieldsValue(value);
  };
  const fields: SearchField[] = auditSearch[name].map((label) =>
    label.endsWith('时间')
      ? { type: 'dateRange', name: label, label, showTime: true }
      : ['服务', '服务名称', '用户', '操作用户', '最后操作人'].includes(label)
        ? {
            type: 'select',
            name: label,
            label,
            options: (label.includes('服务')
              ? ['gcp-customer', 'hzero-iam', 'hzero-platform']
              : ['演示用户', '超级管理员']
            ).map((value) => ({ label: value, value })),
          }
        : { type: 'input', name: label, label },
  );
  return (
    <PageContainer
      title={name}
      extra={
        <Space>
          {name === '操作审计配置' && (
            <Button type="primary" onClick={() => open()}>
              ＋ 新建
            </Button>
          )}
          {name === '数据审计配置' && (
            <Button
              type="primary"
              onClick={() => {
                writeAudit(name, rows);
                message.success('保存成功');
              }}
            >
              保存
            </Button>
          )}
          {['操作审计查询', '数据审计查询'].includes(name) && (
            <Button
              onClick={() => {
                exportAudit(name, filtered);
                message.success('导出成功');
              }}
            >
              导出
            </Button>
          )}
          {!config && name !== '数据审计查询' && (
            <Button
              onClick={() => {
                save([
                  {
                    id: crypto.randomUUID(),
                    ...Object.fromEntries(
                      auditColumns[name].map((c) => [
                        c,
                        c.includes('时间')
                          ? '2026-12-07 00:34:00'
                          : c.includes('结果')
                            ? '成功'
                            : c.includes('主键')
                              ? 'DEMO-001'
                              : '演示记录',
                      ]),
                    ),
                  },
                ]);
              }}
            >
              加载演示记录
            </Button>
          )}
        </Space>
      }
    >
      <SearchForm columns={3} fields={fields} onSearch={setQuery} onReset={() => setQuery({})} />
      <DataTable
        dataSource={filtered}
        pagination={{ defaultPageSize: 10 }}
        scroll={{ x: config ? 1100 : 1500 }}
        columns={[
          ...auditColumns[name].map((title) => ({
            title,
            dataIndex: title,
            width: title.includes('描述') || title === '审计实体' ? 300 : 150,
            render: (value: unknown) =>
              typeof value === 'boolean' ? (
                <Badge status={value ? 'success' : 'error'} text={value ? '启用' : '禁用'} />
              ) : title === '来源' ? (
                <Tag color="orange">{String(value)}</Tag>
              ) : (
                String(value ?? '')
              ),
          })),
          {
            title: '操作',
            width: 200,
            fixed: 'right',
            render: (_, r) => (
              <Space>
                {name === '操作审计配置' ? (
                  <>
                    <a onClick={() => open(r)}>编辑</a>
                    <a
                      onClick={() =>
                        modal.confirm({
                          title: '确认删除该操作审计配置？',
                          onOk: () => {
                            save(rows.filter((v) => v.id !== r.id));
                            message.success('删除成功');
                          },
                        })
                      }
                    >
                      删除
                    </a>
                  </>
                ) : name === '数据审计配置' ? (
                  <>
                    <Button type="link" disabled={!r.启用} onClick={() => open(r)}>
                      编辑
                    </Button>
                    <a
                      onClick={() =>
                        save(rows.map((v) => (v.id === r.id ? { ...v, 启用: !v.启用 } : v)))
                      }
                    >
                      {r.启用 ? '禁用' : '启用'}
                    </a>
                    <Button
                      type="link"
                      disabled={!r.启用}
                      onClick={() => {
                        setView(r);
                        setDetails(true);
                      }}
                    >
                      审计
                    </Button>
                  </>
                ) : (
                  <a
                    onClick={() => {
                      setView(r);
                      setDetails(name === '数据审计查询');
                    }}
                  >
                    {config ? '查看' : '详情'}
                  </a>
                )}
              </Space>
            ),
          },
        ]}
      />
      <Drawer
        title={
          name === '操作审计配置'
            ? `${rows.some((r) => r.id === editing?.id) ? '编辑' : '新建'}操作审计配置`
            : '编辑数据审计配置'
        }
        open={!!editing}
        width={520}
        onClose={() => setEditing(undefined)}
        footer={
          <Space style={{ float: 'right' }}>
            <Button onClick={() => setEditing(undefined)}>取消</Button>
            <Button
              type="primary"
              onClick={async () => {
                const values = await form.validateFields();
                const next = { ...editing!, ...values };
                save(
                  rows.some((r) => r.id === next.id)
                    ? rows.map((r) => (r.id === next.id ? next : r))
                    : [...rows, next],
                );
                setEditing(undefined);
                message.success('保存成功');
              }}
            >
              确定
            </Button>
          </Space>
        }
      >
        <Form form={form} labelCol={{ span: 7 }}>
          {name === '操作审计配置' ? (
            <>
              <Form.Item name="审计类型" label="审计类型" rules={[{ required: true }]}>
                <Select options={['Api', '方法'].map((value) => ({ value, label: value }))} />
              </Form.Item>
              <Form.Item name="审计内容" label="审计内容" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              {['记录请求参数', '记录响应参数', '记录操作数据'].map((label) => (
                <Form.Item key={label} name={label} label={label} valuePropName="checked">
                  <Switch />
                </Form.Item>
              ))}
              <Form.Item name="业务主键" label="业务主键">
                <Input />
              </Form.Item>
              <Form.Item name="操作内容" label="操作内容">
                <Input />
              </Form.Item>
            </>
          ) : (
            <>
              {['服务名', '表名', '展示名称'].map((label) => (
                <Form.Item key={label} name={label} label={label}>
                  <Input disabled={label !== '展示名称'} />
                </Form.Item>
              ))}
            </>
          )}
        </Form>
      </Drawer>
      <Modal
        title={details ? '审计详情' : name === '单据审计配置' ? '查看单据审计配置' : '审计记录详情'}
        open={!!view}
        width={850}
        onCancel={() => setView(undefined)}
        footer={<Button onClick={() => setView(undefined)}>关闭</Button>}
      >
        {details ? (
          <DataTable
            pagination={{ pageSize: 10 }}
            dataSource={[
              {
                id: 'version',
                field: 'objectVersionNumber',
                column: 'object_version_number',
                lang: 'zh_CN',
                before: String(Number(view?.版本 || 285) - 1),
                after: String(view?.版本 || 285),
              },
              {
                id: 'gender',
                field: 'gender',
                column: 'gender',
                lang: 'zh_CN',
                before: 'false',
                after: 'true',
              },
            ]}
            columns={['审计字段名', '审计列名', '语言', '原值', '现值'].map((title, i) => ({
              title,
              dataIndex: ['field', 'column', 'lang', 'before', 'after'][i],
            }))}
          />
        ) : (
          <Form labelCol={{ span: 6 }}>
            {Object.entries(view ?? {})
              .filter(([k]) => k !== 'id')
              .map(([label, value]) => (
                <Form.Item key={label} label={label}>
                  <Input readOnly value={String(value)} />
                </Form.Item>
              ))}
          </Form>
        )}
      </Modal>
    </PageContainer>
  );
}
